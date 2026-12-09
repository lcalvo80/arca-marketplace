-- V15 (V2.0): denunciar desde la ficha y contenido prohibido (MOD-05, MOD-06).
--
-- · Cualquiera puede denunciar un producto publicado: con sesión desde la ficha
--   o, sin cuenta (titulares de derechos), desde el formulario público, que solo
--   abre el servidor con un correo de contacto y límite por IP.
-- · Cada denuncia tiene número visible (acuse), motivo, detalle y enlace de
--   prueba. Se guarda la versión que estaba a la venta y su huella (sha256):
--   la prueba queda preservada aunque el creador suba otra.
-- · Malware, datos personales y contenido ilegal entran como urgentes.
-- · Moderación decide con un motivo por escrito y puede suspender el producto
--   de forma cautelar: sale del catálogo y deja de venderse. Solo moderación
--   levanta la suspensión. Nadie decide sobre lo suyo (PRO-05).
-- · Al creador nunca se le muestra quién denunció.
-- · La tabla no se escribe directamente: todo pasa por funciones.

-- ---------------------------------------------------------------------------
-- Denuncias: número, contacto, prueba, urgencia y decisión.
-- ---------------------------------------------------------------------------
alter table public.reports
  add column number bigint generated always as identity,
  add column contact_email text
    check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  add column evidence_url text
    check (evidence_url is null or (char_length(evidence_url) <= 500 and evidence_url ~* '^https?://')),
  add column version_id uuid references public.artifact_versions (id) on delete set null,
  add column version_label text,
  add column version_sha256 text,
  add column urgent boolean not null default false,
  add column decision text check (decision is null or char_length(decision) <= 2000),
  add column decided_at timestamptz,
  add column suspended boolean not null default false;

alter table public.reports add constraint reports_number_key unique (number);

alter table public.reports drop constraint reports_reason_check;
alter table public.reports add constraint reports_reason_check check (reason in (
  'copyright', 'trademark', 'malware', 'personal_data', 'fraud', 'illegal',
  'inappropriate', 'broken', 'other'));

-- Una denuncia nueva lleva siempre a alguien a quien responder.
alter table public.reports add constraint reports_contact_check
  check (reporter_id is not null or contact_email is not null) not valid;

create index reports_status_idx on public.reports (status, urgent desc, created_at);
create index reports_artifact_idx on public.reports (artifact_id, created_at desc);

-- Ya no se inserta ni se cambia la tabla a mano: solo con las funciones.
drop policy "Reportar" on public.reports;
drop policy if exists "Admin gestiona reportes" on public.reports;
revoke insert, update on public.reports from authenticated;

-- ---------------------------------------------------------------------------
-- Suspensión cautelar del producto.
-- ---------------------------------------------------------------------------
alter table public.artifacts
  add column suspended_at timestamptz,
  add column suspension_reason text;

-- Un producto suspendido no lo vuelve a mover su creador: solo moderación.
create function public.artifacts_suspension_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.suspended_at is not null and new.status is distinct from old.status
     and not public.has_staff('moderator') then
    raise exception 'Este producto está suspendido por una denuncia: escribe a soporte'
      using errcode = '42501';
  end if;
  if (new.suspended_at, new.suspension_reason) is distinct from (old.suspended_at, old.suspension_reason)
     and not public.has_staff('moderator') and current_user not in ('postgres', 'service_role') then
    raise exception 'Solo moderación suspende productos' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger artifacts_suspension_guard before update on public.artifacts
  for each row execute function public.artifacts_suspension_guard();

-- ---------------------------------------------------------------------------
-- Crear una denuncia (uso interno).
-- ---------------------------------------------------------------------------
create function public.create_report(
  reporter uuid, email text, artifact uuid, why text, msg text, evidence text
) returns public.reports
language plpgsql security definer set search_path = '' as $$
declare
  r public.reports;
  a public.artifacts;
  v public.artifact_versions;
begin
  if why is null or why not in ('copyright', 'trademark', 'malware', 'personal_data', 'fraud',
                                'illegal', 'inappropriate', 'broken', 'other') then
    raise exception 'Elige un motivo' using errcode = '22023';
  end if;
  if char_length(coalesce(trim(msg), '')) < 20 then
    raise exception 'Explica qué pasa (al menos 20 caracteres)' using errcode = '22023';
  end if;
  if char_length(trim(msg)) > 2000 then
    raise exception 'El detalle no puede pasar de 2000 caracteres' using errcode = '22023';
  end if;
  evidence := nullif(trim(coalesce(evidence, '')), '');
  if evidence is not null and (char_length(evidence) > 500 or evidence !~* '^https?://') then
    raise exception 'El enlace de prueba debe empezar por https://' using errcode = '22023';
  end if;
  -- Las infracciones de derechos piden una prueba o un detalle que la explique.
  if why in ('copyright', 'trademark') and evidence is null and char_length(trim(msg)) < 60 then
    raise exception 'Para derechos de autor o marca, añade un enlace a la obra original o explica la infracción con más detalle'
      using errcode = '22023';
  end if;

  select * into a from public.artifacts where id = artifact;
  if a.id is null or a.status <> 'approved' then
    raise exception 'Producto no encontrado' using errcode = 'P0002';
  end if;
  if reporter is not null and a.creator_id = reporter then
    raise exception 'No puedes denunciar tu propio producto' using errcode = '22023';
  end if;

  -- Límite: 10 denuncias por hora por persona o correo, y una abierta por producto.
  if (select count(*) from public.reports x
       where (x.reporter_id = reporter or (reporter is null and x.contact_email = lower(trim(email))))
         and x.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Has enviado muchas denuncias seguidas. Espera un poco.' using errcode = '53400';
  end if;
  if exists (select 1 from public.reports x
              where x.artifact_id = a.id and x.status in ('open', 'reviewing')
                and (x.reporter_id = reporter or (reporter is null and x.contact_email = lower(trim(email))))) then
    raise exception 'Ya tienes una denuncia abierta sobre este producto' using errcode = '23505';
  end if;

  -- Prueba preservada: la versión a la venta y la huella de su paquete.
  select * into v from public.artifact_versions where artifact_id = a.id and is_current;

  insert into public.reports (reporter_id, contact_email, artifact_id, reason, details, evidence_url,
                              version_id, version_label, version_sha256, urgent)
  values (reporter, case when reporter is null then lower(trim(email)) end, a.id, why, trim(msg), evidence,
          v.id, v.version, v.sha256, why in ('malware', 'personal_data', 'illegal'))
  returning * into r;
  perform public.audit('report.created', 'report', r.id::text,
                       jsonb_build_object('artifact_id', a.id, 'reason', why, 'urgent', r.urgent));
  return r;
end;
$$;

-- Con sesión, desde la ficha.
create function public.submit_report(artifact uuid, why text, msg text, evidence text default null)
returns table (id uuid, number bigint)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.reports;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if public.is_blocked() then
    raise exception 'Tu cuenta no puede enviar denuncias' using errcode = '42501';
  end if;
  r := public.create_report(me, null, artifact, why, msg, evidence);
  return query select r.id, r.number;
end;
$$;

-- Sin cuenta (titulares de derechos): solo desde el servidor, con límite por IP.
create function public.submit_public_report(email text, artifact uuid, why text, msg text, evidence text default null)
returns table (id uuid, number bigint)
language plpgsql security definer set search_path = '' as $$
declare
  r public.reports;
begin
  if email is null or email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Escribe un correo válido' using errcode = '22023';
  end if;
  r := public.create_report(null, email, artifact, why, msg, evidence);
  return query select r.id, r.number;
end;
$$;

-- ---------------------------------------------------------------------------
-- Decidir: en revisión, resuelta o descartada, con motivo y suspensión opcional.
-- ---------------------------------------------------------------------------
create function public.admin_decide_report(
  target uuid, new_status public.report_status, note text default null, suspend boolean default false
) returns public.reports
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('moderator');
  r public.reports;
begin
  select * into r from public.reports where id = target for update;
  if r.id is null then
    raise exception 'Denuncia no encontrada' using errcode = 'P0002';
  end if;
  perform public.forbid_own_artifact(r.artifact_id);
  if new_status = 'open' then
    raise exception 'Una denuncia no vuelve a abierta' using errcode = '22023';
  end if;
  if r.status in ('resolved', 'dismissed') then
    raise exception 'Esta denuncia ya está decidida' using errcode = '22023';
  end if;
  if new_status in ('resolved', 'dismissed') and char_length(coalesce(trim(note), '')) < 10 then
    raise exception 'Explica la decisión (10 caracteres como mínimo): se envía a quien denunció y al creador'
      using errcode = '22023';
  end if;
  if suspend and new_status = 'dismissed' then
    raise exception 'No se suspende un producto al descartar la denuncia' using errcode = '22023';
  end if;

  update public.reports
     set status = new_status,
         resolved_by = case when new_status in ('resolved', 'dismissed') then me end,
         decision = case when new_status in ('resolved', 'dismissed') then trim(note) else decision end,
         decided_at = case when new_status in ('resolved', 'dismissed') then now() end,
         suspended = suspended or suspend
   where id = target returning * into r;

  if suspend then
    update public.artifacts
       set status = 'archived',
           suspended_at = coalesce(suspended_at, now()),
           suspension_reason = coalesce(nullif(trim(coalesce(note, '')), ''), 'Suspensión cautelar por una denuncia')
     where id = r.artifact_id and suspended_at is null;
  end if;

  perform public.audit('report.' || new_status::text, 'report', target::text,
                       jsonb_build_object('artifact_id', r.artifact_id, 'suspend', suspend,
                                          'reason', nullif(trim(coalesce(note, '')), '')));
  return r;
end;
$$;

-- Levantar la suspensión: el producto vuelve al catálogo.
create function public.admin_lift_suspension(target uuid, reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_staff('moderator');
  perform public.forbid_own_artifact(target);
  if char_length(coalesce(trim(reason), '')) < 10 then
    raise exception 'Explica por qué se levanta (10 caracteres como mínimo)' using errcode = '22023';
  end if;
  update public.artifacts
     set status = 'approved', suspended_at = null, suspension_reason = null
   where id = target and suspended_at is not null;
  if not found then
    raise exception 'Este producto no está suspendido' using errcode = 'P0002';
  end if;
  perform public.audit('artifact.unsuspended', 'artifact', target::text,
                       jsonb_build_object('reason', trim(reason)));
end;
$$;

-- La función antigua sigue funcionando para «en revisión»; decidir pide motivo.
create or replace function public.admin_resolve_report(target uuid, new_status public.report_status) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if new_status <> 'reviewing' then
    raise exception 'Para resolver o descartar, escribe el motivo de la decisión' using errcode = '22023';
  end if;
  perform public.admin_decide_report(target, new_status, null, false);
end;
$$;

-- Mis denuncias (quien denunció ve su número, estado y decisión).
create function public.my_reports()
returns table (id uuid, number bigint, artifact_title text, reason text, status public.report_status,
               decision text, created_at timestamptz, decided_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, r.number, a.title, r.reason, r.status, r.decision, r.created_at, r.decided_at
    from public.reports r left join public.artifacts a on a.id = r.artifact_id
   where r.reporter_id = (select auth.uid())
   order by r.created_at desc
$$;

-- Destinatarios de los avisos por correo. Al creador nunca se le pasa quién denunció.
create function public.report_notify_target(target uuid)
returns table (number bigint, status public.report_status, reason text, decision text,
               suspended boolean, artifact_title text, reporter_email text, creator_email text)
language sql stable security definer set search_path = '' as $$
  select r.number, r.status, r.reason, r.decision, r.suspended, a.title,
         coalesce(r.contact_email, (select u.email from auth.users u where u.id = r.reporter_id)),
         (select u.email from auth.users u where u.id = a.creator_id)
    from public.reports r join public.artifacts a on a.id = r.artifact_id
   where r.id = target
$$;

revoke execute on function public.create_report(uuid, text, uuid, text, text, text),
  public.submit_report(uuid, text, text, text),
  public.submit_public_report(text, uuid, text, text, text),
  public.admin_decide_report(uuid, public.report_status, text, boolean),
  public.admin_lift_suspension(uuid, text), public.my_reports(),
  public.report_notify_target(uuid), public.artifacts_suspension_guard()
  from public, anon, authenticated;
grant execute on function public.submit_report(uuid, text, text, text),
  public.admin_decide_report(uuid, public.report_status, text, boolean),
  public.admin_lift_suspension(uuid, text), public.my_reports()
  to authenticated;
grant execute on function public.submit_public_report(text, uuid, text, text, text),
  public.report_notify_target(uuid)
  to service_role;
