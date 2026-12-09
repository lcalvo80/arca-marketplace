-- V15 (resto): recurso formal contra decisiones de moderación y aviso a los
-- compradores de un producto suspendido (MOD-05, MOD-06).
--
-- · Recurso: el creador puede recurrir una denuncia resuelta contra su
--   producto, y quien denunció (con cuenta) una denuncia descartada. Hay seis
--   meses desde la decisión (DSA, art. 20) y un único recurso por persona y
--   denuncia. Se responde en 72 horas, como el soporte normal (D06).
-- · Lo decide otra persona del equipo de moderación, nunca quien tomó la
--   decisión recurrida ni el creador del producto (PRO-05).
-- · Si el creador gana el recurso, se levanta la suspensión. Si gana quien
--   denunció, la denuncia vuelve a «en revisión» para decidirla de nuevo.
-- · Compradores afectados: al suspender un producto, el servidor obtiene los
--   correos de quienes lo tienen en su biblioteca para avisarles. Solo los ve
--   la clave de servidor.

create type public.appeal_status as enum ('open', 'upheld', 'overturned');

create table public.report_appeals (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  appellant_id uuid not null references public.profiles (id) on delete cascade,
  appellant_role text not null check (appellant_role in ('creator', 'reporter')),
  message text not null check (char_length(message) between 10 and 2000),
  status public.appeal_status not null default 'open',
  decision text check (char_length(decision) <= 2000),
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  due_at timestamptz not null default now() + interval '72 hours',
  unique (report_id, appellant_id)
);
create index report_appeals_open_idx on public.report_appeals (status, due_at);
alter table public.report_appeals enable row level security;
revoke all on public.report_appeals from anon, authenticated;
comment on table public.report_appeals is 'Recursos contra decisiones de moderación (MOD-05).';

-- Quién puede recurrir una denuncia ya decidida, o null si nadie (o fuera de plazo).
create function public.report_appeal_role(r public.reports, who uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when r.decided_at is null or r.decided_at < now() - interval '6 months' then null
    when r.status = 'resolved'
         and exists (select 1 from public.artifacts a where a.id = r.artifact_id and a.creator_id = who) then 'creator'
    when r.status = 'dismissed' and r.reporter_id = who then 'reporter'
  end
$$;

-- Lo que ve quien recurre: la decisión, si puede recurrir y su recurso.
create function public.my_appeal(target uuid)
returns table (number bigint, artifact_title text, status public.report_status, decision text,
               decided_at timestamptz, suspended boolean, can_appeal boolean, role text,
               appeal_status public.appeal_status, appeal_decision text, appeal_due_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.reports;
  a public.report_appeals;
  role text;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  select * into r from public.reports where id = target;
  if r.id is null then
    raise exception 'Denuncia no encontrada' using errcode = 'P0002';
  end if;
  select * into a from public.report_appeals x where x.report_id = r.id and x.appellant_id = me;
  role := coalesce(a.appellant_role, public.report_appeal_role(r, me));
  if role is null and r.reporter_id is distinct from me
     and not exists (select 1 from public.artifacts x where x.id = r.artifact_id and x.creator_id = me) then
    -- Ni denunció ni es el creador: como si no existiera.
    raise exception 'Denuncia no encontrada' using errcode = 'P0002';
  end if;
  return query
    select r.number, (select x.title from public.artifacts x where x.id = r.artifact_id), r.status, r.decision,
           r.decided_at, r.suspended, a.id is null and public.report_appeal_role(r, me) is not null, role,
           a.status, a.decision, a.due_at;
end;
$$;

create function public.appeal_report(target uuid, msg text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.reports;
  role text;
  appeal_id uuid;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  select * into r from public.reports where id = target for update;
  if r.id is null then
    raise exception 'Denuncia no encontrada' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.report_appeals x where x.report_id = r.id and x.appellant_id = me) then
    raise exception 'Ya has recurrido esta decisión' using errcode = '23505';
  end if;
  role := public.report_appeal_role(r, me);
  if role is null then
    raise exception 'Esta decisión no se puede recurrir (o ha pasado el plazo de seis meses)' using errcode = '22023';
  end if;
  if char_length(coalesce(btrim(msg), '')) < 10 then
    raise exception 'Explica por qué no estás de acuerdo (al menos 10 caracteres)' using errcode = '22023';
  end if;
  insert into public.report_appeals (report_id, appellant_id, appellant_role, message)
  values (r.id, me, role, btrim(msg))
  returning id into appeal_id;
  perform public.audit('report.appealed', 'report', r.id::text, jsonb_build_object('appeal', appeal_id, 'role', role));
  return appeal_id;
end;
$$;

-- Recursos para moderación, los más urgentes primero.
create function public.admin_report_appeals()
returns table (id uuid, report_id uuid, report_number bigint, artifact_title text, appellant_role text,
               message text, report_reason text, report_decision text, suspended boolean,
               status public.appeal_status, created_at timestamptz, due_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('moderator');
  return query
    select x.id, r.id, r.number, a.title, x.appellant_role, x.message, r.reason, r.decision,
           r.suspended, x.status, x.created_at, x.due_at
      from public.report_appeals x
      join public.reports r on r.id = x.report_id
      left join public.artifacts a on a.id = r.artifact_id
     where x.status = 'open'
     order by x.due_at
     limit 200;
end;
$$;

create function public.admin_decide_appeal(target uuid, overturn boolean, note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('moderator');
  x public.report_appeals;
  r public.reports;
  why text := btrim(coalesce(note, ''));
begin
  select * into x from public.report_appeals where id = target for update;
  if x.id is null then
    raise exception 'Recurso no encontrado' using errcode = 'P0002';
  end if;
  if x.status <> 'open' then
    raise exception 'Este recurso ya está decidido' using errcode = '22023';
  end if;
  select * into r from public.reports where id = x.report_id for update;
  perform public.forbid_own_artifact(r.artifact_id);
  if r.resolved_by = me then
    raise exception 'Un recurso lo decide otra persona, no quien tomó la decisión' using errcode = '42501';
  end if;
  if char_length(why) < 10 then
    raise exception 'Explica la decisión (10 caracteres como mínimo): se envía a quien recurrió' using errcode = '22023';
  end if;

  update public.report_appeals
     set status = case when overturn then 'overturned'::public.appeal_status else 'upheld' end,
         decision = why, decided_by = me, decided_at = now()
   where id = x.id;

  if overturn and x.appellant_role = 'creator' then
    update public.artifacts
       set status = 'approved', suspended_at = null, suspension_reason = null
     where id = r.artifact_id and suspended_at is not null;
    update public.reports set suspended = false where id = r.id;
  elsif overturn then
    -- Gana quien denunció: la denuncia se vuelve a decidir.
    update public.reports set status = 'reviewing', resolved_by = null, decided_at = null where id = r.id;
  end if;

  perform public.audit('report.appeal_' || case when overturn then 'overturned' else 'upheld' end,
                       'report', r.id::text, jsonb_build_object('appeal', x.id, 'reason', why));
end;
$$;

-- Correo de quien recurrió (para el acuse y la decisión).
create function public.appeal_notify_target(target uuid)
returns table (report_id uuid, number bigint, artifact_title text, status public.appeal_status,
               decision text, role text, email text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.number, a.title, x.status, x.decision, x.appellant_role,
         (select u.email from auth.users u where u.id = x.appellant_id)
    from public.report_appeals x
    join public.reports r on r.id = x.report_id
    left join public.artifacts a on a.id = r.artifact_id
   where x.id = target
$$;

-- Compradores de un producto suspendido por una denuncia (para avisarles).
create function public.report_affected_buyers(target uuid)
returns table (user_id uuid, email text, order_id uuid, artifact_title text, reason text)
language sql stable security definer set search_path = '' as $$
  select e.buyer_id, u.email, e.order_id, a.title, r.reason
    from public.reports r
    join public.artifacts a on a.id = r.artifact_id
    join public.entitlements e on e.artifact_id = r.artifact_id
    join auth.users u on u.id = e.buyer_id
   where r.id = target and r.suspended and u.email is not null
   limit 5000
$$;

revoke execute on function
  public.report_appeal_role(public.reports, uuid),
  public.my_appeal(uuid),
  public.appeal_report(uuid, text),
  public.admin_report_appeals(),
  public.admin_decide_appeal(uuid, boolean, text),
  public.appeal_notify_target(uuid),
  public.report_affected_buyers(uuid)
  from public, anon, authenticated;
grant execute on function
  public.my_appeal(uuid),
  public.appeal_report(uuid, text),
  public.admin_report_appeals(),
  public.admin_decide_appeal(uuid, boolean, text)
  to authenticated;
grant execute on function
  public.appeal_notify_target(uuid),
  public.report_affected_buyers(uuid)
  to service_role;
