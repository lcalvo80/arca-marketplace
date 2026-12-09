-- V9 (PRO-05, IAM-04): roles internos acumulables y verificación en dos pasos.
--
-- `profiles.role` sigue siendo comprador / creador / admin. Encima, el admin
-- concede roles internos (moderación, soporte, finanzas) a cuentas concretas,
-- con caducidad opcional; nadie se los concede a sí mismo. Cada rol solo abre
-- las funciones de su área. Con `staff_mfa_required` activado, el personal y
-- el admin necesitan una sesión verificada en dos pasos (aal2) para todo lo
-- interno. Nadie (tampoco el admin) aprueba ni modera un producto propio.

create type public.staff_role as enum ('moderator', 'support', 'finance');

create table public.staff_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.staff_role not null,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  primary key (user_id, role)
);
alter table public.staff_roles enable row level security;
revoke all on public.staff_roles from anon, authenticated;

alter table public.platform_settings
  add column staff_mfa_required boolean not null default false;

-- ¿La sesión cumple la verificación en dos pasos exigida al personal?
create function public.mfa_satisfied() returns boolean
language sql stable security definer set search_path = '' as $$
  select not coalesce((select s.staff_mfa_required from public.platform_settings s where s.id), false)
      or coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
$$;

-- El admin también necesita la verificación en dos pasos cuando se exige.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  ) and public.mfa_satisfied()
$$;

-- Rol interno vigente (el admin los tiene todos).
create function public.has_staff(wanted public.staff_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or (
    public.mfa_satisfied() and exists (
      select 1 from public.staff_roles r
       where r.user_id = (select auth.uid()) and r.role = wanted
         and (r.expires_at is null or r.expires_at > now())
         and not exists (select 1 from public.profiles p
                          where p.id = r.user_id and (p.blocked_at is not null or p.closed_at is not null))
    )
  )
$$;

create function public.require_staff(wanted public.staff_role) returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_staff(wanted) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501';
  end if;
  return (select auth.uid());
end;
$$;

-- Modera este artefacto: tiene el rol y el producto no es suyo.
create function public.moderates(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_staff('moderator')
     and not exists (select 1 from public.artifacts a where a.id = target and a.creator_id = (select auth.uid()))
$$;

create function public.forbid_own_artifact(target uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.artifacts a where a.id = target and a.creator_id = (select auth.uid())) then
    raise exception 'No puedes revisar tu propio producto: lo hace otra persona del equipo' using errcode = '42501';
  end if;
end;
$$;

-- Qué puede hacer la persona en la administración (para el menú y los avisos).
create function public.my_staff_access()
returns table (is_admin boolean, roles public.staff_role[], mfa_required boolean, mfa_ok boolean)
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'),
         coalesce((select array_agg(r.role order by r.role) from public.staff_roles r
                    where r.user_id = (select auth.uid())
                      and (r.expires_at is null or r.expires_at > now())), '{}'),
         coalesce((select s.staff_mfa_required from public.platform_settings s where s.id), false),
         public.mfa_satisfied()
$$;

create function public.admin_list_staff()
returns table (user_id uuid, username text, display_name text, email text, role public.staff_role,
               granted_at timestamptz, expires_at timestamptz, granted_by_name text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select r.user_id, p.username, p.display_name, u.email::text, r.role, r.granted_at, r.expires_at,
           coalesce(g.display_name, g.username)
      from public.staff_roles r
      join public.profiles p on p.id = r.user_id
      left join auth.users u on u.id = r.user_id
      left join public.profiles g on g.id = r.granted_by
     order by p.username, r.role;
end;
$$;

-- Alta interna controlada: solo el admin, nunca a sí mismo, siempre auditado.
create function public.admin_grant_staff(target text, wanted public.staff_role, expires timestamptz default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_admin();
  who uuid;
begin
  select p.id into who from public.profiles p
    left join auth.users u on u.id = p.id
   where (p.username = lower(trim(target)) or lower(u.email) = lower(trim(target)))
     and p.closed_at is null
   limit 1;
  if who is null then
    raise exception 'No hay ninguna cuenta con ese usuario o correo' using errcode = 'P0002';
  end if;
  if who = me then
    raise exception 'No puedes cambiar tus propios roles' using errcode = '42501';
  end if;
  if expires is not null and expires <= now() then
    raise exception 'La caducidad tiene que ser futura' using errcode = '22023';
  end if;
  insert into public.staff_roles (user_id, role, granted_by, expires_at)
  values (who, wanted, me, expires)
  on conflict (user_id, role) do update
    set granted_by = excluded.granted_by, granted_at = now(), expires_at = excluded.expires_at;
  perform public.audit('staff.grant', 'user', who::text,
                       jsonb_build_object('role', wanted, 'expires_at', expires));
  return who;
end;
$$;

create function public.admin_revoke_staff(target uuid, wanted public.staff_role)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_admin();
begin
  if target = me then
    raise exception 'No puedes cambiar tus propios roles' using errcode = '42501';
  end if;
  delete from public.staff_roles where user_id = target and role = wanted;
  if found then
    perform public.audit('staff.revoke', 'user', target::text, jsonb_build_object('role', wanted));
  end if;
end;
$$;

-- Exigir la verificación en dos pasos solo se activa desde una sesión que ya
-- la ha pasado: así el admin no se queda fuera.
create function public.admin_set_staff_mfa(required boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if required and coalesce((select auth.jwt()) ->> 'aal', '') <> 'aal2' then
    raise exception 'Activa la verificación en dos pasos en tu cuenta y entra con ella antes de exigirla'
      using errcode = '42501';
  end if;
  update public.platform_settings set staff_mfa_required = required, updated_at = now() where id;
  perform public.audit('settings.staff_mfa', 'platform_settings', 'true',
                       jsonb_build_object('required', required));
end;
$$;

revoke execute on function public.mfa_satisfied(), public.has_staff(public.staff_role),
  public.require_staff(public.staff_role), public.moderates(uuid), public.forbid_own_artifact(uuid),
  public.my_staff_access(), public.admin_list_staff(),
  public.admin_grant_staff(text, public.staff_role, timestamptz),
  public.admin_revoke_staff(uuid, public.staff_role), public.admin_set_staff_mfa(boolean)
  from public, anon;
revoke execute on function public.require_staff(public.staff_role), public.forbid_own_artifact(uuid)
  from authenticated;
grant execute on function public.mfa_satisfied(), public.has_staff(public.staff_role),
  public.moderates(uuid), public.my_staff_access(), public.admin_list_staff(),
  public.admin_grant_staff(text, public.staff_role, timestamptz),
  public.admin_revoke_staff(uuid, public.staff_role), public.admin_set_staff_mfa(boolean)
  to authenticated;
grant execute on function public.has_staff(public.staff_role), public.moderates(uuid) to anon;

-- Lecturas que necesita moderación (antes, solo el admin).
drop policy "Artefactos aprobados, propios o admin" on public.artifacts;
create policy "Artefactos aprobados, propios o moderación" on public.artifacts
  for select to anon, authenticated
  using (status = 'approved' or creator_id = (select auth.uid()) or (select public.has_staff('moderator')));

drop policy "Ver mis reportes o admin" on public.reports;
create policy "Ver mis reportes o moderación" on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.has_staff('moderator')));

drop policy "Admin lee los paquetes para revisarlos" on storage.objects;
create policy "Moderación lee los paquetes para revisarlos" on storage.objects
  for select to authenticated
  using (bucket_id = 'artifact-files' and (select public.has_staff('moderator')));

drop policy "Historial de versiones: creador y admin" on public.artifact_version_events;
create policy "Historial de versiones: creador y moderación" on public.artifact_version_events
  for select to authenticated
  using ((select public.owns_artifact(artifact_id)) or (select public.has_staff('moderator')));

drop policy "Pruebas: creador y admin" on public.compatibility_tests;
create policy "Pruebas: creador y moderación" on public.compatibility_tests
  for select to authenticated
  using (
    (select public.has_staff('moderator'))
    or exists (select 1 from public.artifact_versions v
                where v.id = version_id and (select public.owns_artifact(v.artifact_id)))
  );

-- Funciones existentes, cada una con el permiso de su área.
-- Moderación: revisar, apartar y probar; nunca un producto propio.

create or replace function public.admin_review_artifact(target uuid, approve boolean, reason text default null)
returns public.artifacts
language plpgsql security definer set search_path = '' as $$
declare
  a public.artifacts;
  pending uuid;
begin
  perform public.require_staff('moderator');
  perform public.forbid_own_artifact(target);
  select * into a from public.artifacts where id = target for update;
  if a.id is null then
    raise exception 'Artefacto no encontrado' using errcode = 'P0002';
  end if;
  if a.status <> 'pending_review' then
    raise exception 'El artefacto no está pendiente de revisión' using errcode = '22023';
  end if;
  if not approve and char_length(coalesce(trim(reason), '')) < 10 then
    raise exception 'Explica el motivo del rechazo (10 caracteres como mínimo)' using errcode = '22023';
  end if;

  -- La versión pendiente más reciente se decide junto con el artefacto.
  select id into pending from public.artifact_versions
   where artifact_id = target and review_status = 'pending'
   order by string_to_array(version, '.')::int[] desc limit 1;

  if approve then
    if pending is null and not exists (
      select 1 from public.artifact_versions where artifact_id = target and review_status = 'approved'
    ) then
      raise exception 'El artefacto no tiene ningún paquete que aprobar' using errcode = '22023';
    end if;
    if pending is not null then
      update public.artifact_versions
         set review_status = 'approved', reviewed_at = now(), rejection_reason = null
       where id = pending;
    end if;
    perform public.promote_latest_version(target);
    update public.artifacts set status = 'approved', rejection_reason = null
     where id = target returning * into a;
  else
    -- El paquete pendiente no se rechaza: si el problema era la ficha, el
    -- creador la corrige y lo reenvía; si era el paquete, lo sustituye.
    update public.artifacts set status = 'rejected', rejection_reason = trim(reason)
     where id = target returning * into a;
  end if;

  perform public.audit(case when approve then 'artifact.approve' else 'artifact.reject' end,
                       'artifact', target::text,
                       jsonb_build_object('reason', reason, 'version_id', case when approve then pending end));
  return a;
end;
$$;

create or replace function public.admin_review_version(target uuid, approve boolean, reason text default null)
returns public.artifact_versions
language plpgsql security definer set search_path = '' as $$
declare
  v public.artifact_versions;
begin
  perform public.require_staff('moderator');
  perform public.forbid_own_artifact((select v0.artifact_id from public.artifact_versions v0 where v0.id = target));
  select * into v from public.artifact_versions where id = target for update;
  if v.id is null then
    raise exception 'Versión no encontrada' using errcode = 'P0002';
  end if;
  if v.review_status <> 'pending' then
    raise exception 'La versión ya está revisada' using errcode = '22023';
  end if;
  if not approve and char_length(coalesce(trim(reason), '')) < 10 then
    raise exception 'Explica el motivo del rechazo (10 caracteres como mínimo)' using errcode = '22023';
  end if;

  update public.artifact_versions
     set review_status = case when approve then 'approved'::public.review_status else 'rejected' end,
         reviewed_at = now(),
         rejection_reason = case when approve then null else trim(reason) end
   where id = target returning * into v;
  if approve and exists (select 1 from public.artifacts where id = v.artifact_id and status = 'approved') then
    perform public.promote_latest_version(v.artifact_id);
    select * into v from public.artifact_versions where id = target;
  end if;

  perform public.audit(case when approve then 'version.approve' else 'version.reject' end,
                       'artifact_version', target::text,
                       jsonb_build_object('artifact_id', v.artifact_id, 'version', v.version, 'reason', reason));
  return v;
end;
$$;

create or replace function public.admin_move_version(target uuid, to_status public.review_status, reason text)
returns public.artifact_versions
language plpgsql security definer set search_path = '' as $$
declare
  v public.artifact_versions;
  a public.artifacts;
begin
  perform public.require_staff('moderator');
  perform public.forbid_own_artifact((select v0.artifact_id from public.artifact_versions v0 where v0.id = target));
  if to_status not in ('quarantined', 'withdrawn', 'pending', 'rejected') then
    raise exception 'Usa la revisión para aprobar o rechazar una versión en revisión' using errcode = '22023';
  end if;
  if char_length(coalesce(trim(reason), '')) < 10 then
    raise exception 'Explica el motivo (10 caracteres como mínimo)' using errcode = '22023';
  end if;
  select * into v from public.artifact_versions where id = target;
  if v.id is null then
    raise exception 'Versión no encontrada' using errcode = 'P0002';
  end if;
  select * into a from public.artifacts where id = v.artifact_id for update;
  select * into v from public.artifact_versions where id = target for update;
  -- Desde revisión solo se aparta a cuarentena; rechazar es cosa de la revisión.
  if to_status in ('pending', 'rejected') and v.review_status <> 'quarantined' then
    raise exception 'Solo se libera o se rechaza así una versión en cuarentena' using errcode = '22023';
  end if;
  if not public.version_transition_allowed(v.review_status, to_status) or v.review_status = to_status then
    raise exception 'Cambio de estado no permitido: % → %', v.review_status, to_status using errcode = '23514';
  end if;

  update public.artifact_versions
     set review_status = to_status,
         is_current = false,
         reviewed_at = now(),
         rejection_reason = case when to_status = 'pending' then null else trim(reason) end
   where id = target returning * into v;

  if to_status = 'withdrawn' and a.status = 'approved' then
    -- Vuelve a la versión segura anterior; si no queda ninguna, el artefacto
    -- sale del catálogo y deja de venderse.
    perform public.promote_latest_version(a.id);
    if not exists (select 1 from public.artifact_versions where artifact_id = a.id and is_current) then
      update public.artifacts set status = 'archived', rejection_reason = trim(reason) where id = a.id;
    end if;
    select * into v from public.artifact_versions where id = target;
  end if;

  perform public.audit('version.' || to_status::text, 'artifact_version', target::text,
                       jsonb_build_object('artifact_id', v.artifact_id, 'version', v.version, 'reason', trim(reason)));
  return v;
end;
$$;

create or replace function public.admin_record_compat_test(
  target uuid, target_combo smallint, result public.compat_result,
  notes text default null, evidence_url text default null, minutes smallint default null
) returns public.compatibility_tests
language plpgsql security definer set search_path = '' as $$
declare
  v public.artifact_versions;
  r public.compatibility_tests;
begin
  perform public.require_staff('moderator');
  perform public.forbid_own_artifact((select v0.artifact_id from public.artifact_versions v0 where v0.id = target));
  select * into v from public.artifact_versions where id = target;
  if v.id is null then
    raise exception 'Versión no encontrada' using errcode = 'P0002';
  end if;
  if v.review_status in ('rejected', 'withdrawn') then
    raise exception 'No se prueban versiones rechazadas o retiradas' using errcode = '22023';
  end if;
  -- MOD-03: quien creó el producto no registra sus propias pruebas.
  if exists (select 1 from public.artifacts a where a.id = v.artifact_id and a.creator_id = (select auth.uid())) then
    raise exception 'No puedes registrar pruebas de tu propio producto' using errcode = '42501';
  end if;
  if result = 'failed' and char_length(coalesce(trim(notes), '')) < 10 then
    raise exception 'Describe el fallo (10 caracteres como mínimo)' using errcode = '22023';
  end if;
  if not exists (select 1 from public.compatibility_targets where id = target_combo and active) then
    raise exception 'Combinación no válida' using errcode = '22023';
  end if;
  insert into public.compatibility_tests (version_id, target_id, result, zip_sha256, notes, evidence_url, minutes, tester_id)
  values (v.id, target_combo, result, v.sha256, nullif(trim(notes), ''), nullif(trim(evidence_url), ''), minutes, (select auth.uid()))
  returning * into r;
  perform public.audit('compat.test', 'artifact_version', v.id::text,
                       jsonb_build_object('target', target_combo, 'result', result, 'sha256', v.sha256));
  return r;
end;
$$;

create or replace function public.admin_save_compat_target(
  target smallint, client text, plan text, import_mode text, active boolean, sort_order smallint
) returns public.compatibility_targets
language plpgsql security definer set search_path = '' as $$
declare
  t public.compatibility_targets;
begin
  perform public.require_staff('moderator');
  if target is null then
    insert into public.compatibility_targets (client, plan, import_mode, active, sort_order)
    values (trim(client), trim(plan), coalesce(trim(import_mode), ''), coalesce(active, true), coalesce(sort_order, 0))
    returning * into t;
  else
    update public.compatibility_targets c
       set client = trim(admin_save_compat_target.client), plan = trim(admin_save_compat_target.plan),
           import_mode = coalesce(trim(admin_save_compat_target.import_mode), ''),
           active = coalesce(admin_save_compat_target.active, c.active),
           sort_order = coalesce(admin_save_compat_target.sort_order, c.sort_order)
     where c.id = target returning * into t;
    if t.id is null then
      raise exception 'Combinación no encontrada' using errcode = 'P0002';
    end if;
  end if;
  perform public.audit('compat.target.save', 'compatibility_target', t.id::text, to_jsonb(t));
  return t;
end;
$$;

create or replace function public.admin_resolve_report(target uuid, new_status public.report_status) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('moderator');
begin
  update public.reports
     set status = new_status,
         resolved_by = case when new_status in ('resolved', 'dismissed') then me else null end
   where id = target;
  if not found then
    raise exception 'Reporte no encontrado' using errcode = 'P0002';
  end if;
  perform public.audit('report.' || new_status::text, 'report', target::text);
end;
$$;

create or replace function public.can_view_artifact(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.artifacts a
     where a.id = target
       and (a.status = 'approved' or a.creator_id = (select auth.uid()) or public.has_staff('moderator'))
  )
$$;

create or replace function public.version_compatibility(target uuid)
returns table (
  target_id smallint, client text, plan text, import_mode text,
  state text, tested_at timestamptz, notes text
)
language sql stable security definer set search_path = '' as $$
  select t.id, t.client, t.plan, t.import_mode,
         case
           when last.result is null then 'untested'
           when last.tested_at < now() - make_interval(days => s.compat_max_age_days) then 'stale'
           else last.result::text
         end,
         last.tested_at,
         case when last.result = 'failed' then last.notes end
    from public.compatibility_targets t
    cross join public.platform_settings s
    join public.artifact_versions v on v.id = target
    left join lateral (
      select ct.result, ct.tested_at, ct.notes
        from public.compatibility_tests ct
       where ct.version_id = v.id and ct.target_id = t.id
       order by ct.tested_at desc, ct.id desc limit 1
    ) last on true
   where t.active
     and (
       (v.review_status in ('approved', 'superseded') and public.can_view_artifact(v.artifact_id))
       or public.owns_artifact(v.artifact_id)
       or public.has_staff('moderator')
     )
   order by t.sort_order, t.client, t.plan, t.import_mode
$$;

create or replace function public.artifacts_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  privileged boolean := (select auth.role()) = 'service_role' or public.moderates(coalesce(new.id, old.id))
                        or current_user in ('postgres', 'supabase_admin');
begin
  if not privileged then
    if tg_op = 'INSERT' and new.status <> 'draft' then
      raise exception 'Un artefacto nuevo empieza como borrador' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' then
      if new.featured is distinct from old.featured then
        raise exception 'Solo el admin destaca artefactos' using errcode = '42501';
      end if;
      -- Cambiar el contenido de un artefacto publicado lo devuelve a revisión.
      if old.status = 'approved' and new.status = 'approved' and (
           new.slug, new.title, new.tagline, new.description_md, new.category_id, new.tags,
           new.requirements_md, new.cover_path, new.demo_path, new.claude_share_url
         ) is distinct from (
           old.slug, old.title, old.tagline, old.description_md, old.category_id, old.tags,
           old.requirements_md, old.cover_path, old.demo_path, old.claude_share_url
         ) then
        new.status := 'pending_review';
      end if;
      if new.status is distinct from old.status
         and new.status not in ('draft', 'pending_review', 'archived') then
        raise exception 'Estado no permitido: %', new.status using errcode = '42501';
      end if;
      if new.status = 'pending_review' and old.status is distinct from 'pending_review'
         and not exists (select 1 from public.artifact_versions v where v.artifact_id = new.id) then
        raise exception 'Sube el paquete del artefacto antes de enviarlo a revisión' using errcode = '23514';
      end if;
      new.rejection_reason := case when new.status is distinct from old.status then null
                                   else old.rejection_reason end;
    else
      new.rejection_reason := null;
    end if;
  end if;

  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

create or replace function public.artifact_versions_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  privileged boolean := (select auth.role()) = 'service_role' or public.moderates(coalesce(new.artifact_id, old.artifact_id))
                        or current_user in ('postgres', 'supabase_admin');
begin
  if exists (
    select 1 from public.artifact_versions v
     where v.artifact_id = new.artifact_id
       and string_to_array(v.version, '.')::int[] >= string_to_array(new.version, '.')::int[]
  ) then
    raise exception 'La versión % debe ser mayor que las anteriores', new.version using errcode = '23514';
  end if;
  if not privileged then
    new.review_status := 'pending';
    new.is_current := false;
    new.rejection_reason := null;
    new.reviewed_at := null;
  end if;
  return new;
end;
$$;

create or replace function public.artifact_media_review() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  target uuid := coalesce(new.artifact_id, old.artifact_id);
  privileged boolean := (select auth.role()) = 'service_role' or public.moderates(target);
begin
  if not privileged then
    update public.artifacts set status = 'pending_review'
     where id = target and status = 'approved';
  end if;
  return coalesce(new, old);
end;
$$;

-- Soporte: la bandeja y los casos.

create or replace function public.admin_tickets(only_status public.ticket_status default null)
returns table (id uuid, number bigint, subject text, category public.ticket_category,
               priority public.ticket_priority, status public.ticket_status, due_at timestamptz,
               escalated_at timestamptz, updated_at timestamptz, artifact_title text,
               assignee_name text, overdue boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('support');
  return query
    select t.id, t.number, t.subject, t.category, t.priority, t.status, t.due_at, t.escalated_at,
           t.updated_at, a.title, coalesce(p.display_name, p.username),
           t.status not in ('resolved', 'closed') and t.due_at < now()
      from public.tickets t
      left join public.artifacts a on a.id = t.artifact_id
      left join public.profiles p on p.id = t.assignee_id
     where only_status is null or t.status = only_status
     order by (t.status in ('resolved', 'closed')), t.escalated_at desc nulls last,
              t.priority desc, t.due_at
     limit 300;
end;
$$;

create or replace function public.admin_update_ticket(
  target uuid, new_status public.ticket_status, new_priority public.ticket_priority,
  assign_to_me boolean, share boolean
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('support');
  t public.tickets;
begin
  select * into t from public.tickets x where x.id = target for update;
  if t.id is null then
    raise exception 'Caso no encontrado' using errcode = 'P0002';
  end if;
  if share and t.creator_id is null then
    raise exception 'Este caso no está ligado a ningún producto' using errcode = '22023';
  end if;
  update public.tickets x
     set status = case when assign_to_me and new_status = 'open' then 'assigned' else new_status end,
         priority = new_priority,
         assignee_id = case when assign_to_me then me else x.assignee_id end,
         due_at = case when new_priority <> t.priority then x.created_at + public.ticket_sla(new_priority) else x.due_at end,
         shared_with_creator = share,
         creator_due_at = case
           when share and not t.shared_with_creator then now() + interval '72 hours'
           when not share then null else x.creator_due_at end,
         closed_at = case when new_status = 'closed' then coalesce(x.closed_at, now()) else null end
   where x.id = t.id;
  if share and not t.shared_with_creator then
    insert into public.ticket_messages (ticket_id, author_role, body)
    values (t.id, 'system', 'Soporte ha pedido ayuda al creador del producto.');
  end if;
  if new_status is distinct from t.status then
    insert into public.ticket_messages (ticket_id, author_role, body)
    values (t.id, 'system', 'Estado del caso: ' || case new_status
      when 'open' then 'abierto' when 'assigned' then 'en curso' when 'waiting' then 'esperando tu respuesta'
      when 'resolved' then 'resuelto' else 'cerrado' end || '.');
  end if;
  perform public.audit('ticket.update', 'ticket', t.id::text,
    jsonb_build_object('number', t.number, 'from_status', t.status, 'to_status', new_status,
                       'priority', new_priority, 'shared_with_creator', share, 'assigned_to_me', assign_to_me));
end;
$$;

create or replace function public.ticket_role(t public.tickets) returns public.ticket_author
language sql stable security definer set search_path = '' as $$
  select case
    when public.has_staff('support') then 'support'::public.ticket_author
    when t.requester_id = (select auth.uid()) then 'requester'::public.ticket_author
    when t.shared_with_creator and t.creator_id = (select auth.uid()) then 'creator'::public.ticket_author
  end
$$;

-- Finanzas: pedidos y reembolsos.

create or replace function public.admin_list_orders(search text default null, max_count integer default 100)
returns table (
  id uuid, created_at timestamptz, status public.order_status, amount_cents integer,
  platform_fee_cents integer, tax_cents integer, currency public.currency_code,
  has_payment boolean, buyer_email text, buyer_username text,
  artifact_title text, artifact_slug text
)
language plpgsql stable security definer set search_path = '' as $$
declare
  q text := nullif(btrim(coalesce(search, '')), '');
begin
  perform public.require_staff('finance');
  return query
    select o.id, o.created_at, o.status, o.amount_cents, o.platform_fee_cents, o.tax_cents,
           o.currency, o.stripe_payment_intent_id is not null,
           u.email::text, p.username, a.title, a.slug
      from public.orders o
      join public.profiles p on p.id = o.buyer_id
      join auth.users u on u.id = o.buyer_id
      join public.artifacts a on a.id = o.artifact_id
     where q is null
        or o.id::text like lower(q) || '%'
        or u.email ilike '%' || q || '%'
        or p.username ilike '%' || q || '%'
        or a.title ilike '%' || q || '%'
     order by o.created_at desc
     limit least(greatest(coalesce(max_count, 100), 1), 500);
end;
$$;

create or replace function public.admin_refund_order(target uuid, reason text)
returns table (payment_intent text, amount_cents integer, currency public.currency_code)
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  why text := btrim(coalesce(reason, ''));
begin
  perform public.require_staff('finance');
  if char_length(why) not between 5 and 500 then
    raise exception 'Explica el motivo (de 5 a 500 caracteres)' using errcode = '22023';
  end if;
  select * into o from public.orders where id = target for update;
  if o.id is null then
    raise exception 'Pedido no encontrado' using errcode = 'P0002';
  end if;
  if o.status <> 'paid' then
    raise exception 'Solo se reembolsan pedidos pagados' using errcode = '22023';
  end if;
  if o.amount_cents = 0 or o.stripe_payment_intent_id is null then
    raise exception 'Este pedido no tiene un pago de Stripe que reembolsar' using errcode = '22023';
  end if;
  perform public.audit('order.refund_requested', 'order', o.id::text, jsonb_build_object('reason', why));
  return query select o.stripe_payment_intent_id, o.amount_cents, o.currency;
end;
$$;
