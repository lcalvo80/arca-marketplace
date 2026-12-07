-- Fase 4 · Panel del creador y moderación.
--
-- Reglas nuevas:
-- 1. Para publicar hace falta aceptar el acuerdo de creador y no estar bloqueado.
-- 2. Cada versión del paquete se revisa. Solo una versión aprobada puede ser la
--    «actual» (la que se entrega al comprador). El creador no la elige.
-- 3. Si el creador cambia el contenido de un artefacto ya publicado, vuelve a revisión.
-- 4. Las acciones del admin pasan por funciones que dejan rastro en audit_log.

-- ---------------------------------------------------------------------------
-- Perfiles: acuerdo de creador y bloqueo
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column creator_agreement_at timestamptz,
  add column blocked_at timestamptz;

grant select (creator_agreement_at) on public.profiles to authenticated;

create function public.is_blocked() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and blocked_at is not null
  )
$$;

-- ¿Puede quien pregunta crear o cambiar artefactos? Admin, o creador con acuerdo y sin bloqueo.
create function public.can_publish() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
     where id = (select auth.uid())
       and blocked_at is null
       and (role = 'admin' or (role = 'creator' and creator_agreement_at is not null))
  )
$$;

-- Acepta el acuerdo de creador. Si era comprador, lo convierte en creador.
create function public.accept_creator_agreement() returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles;
begin
  select * into me from public.profiles where id = (select auth.uid());
  if me.id is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if me.blocked_at is not null then
    raise exception 'Cuenta bloqueada' using errcode = '42501';
  end if;
  if me.role = 'buyer' then
    perform public.become_creator();
  end if;
  update public.profiles
     set creator_agreement_at = coalesce(creator_agreement_at, now())
   where id = me.id
  returning * into me;
  return me;
end;
$$;

-- ---------------------------------------------------------------------------
-- Versiones: estado de revisión
-- ---------------------------------------------------------------------------
create type public.review_status as enum ('pending', 'approved', 'rejected');

alter table public.artifact_versions
  add column review_status public.review_status not null default 'pending',
  add column rejection_reason text check (char_length(rejection_reason) <= 1000),
  add column reviewed_at timestamptz;

-- Una versión actual siempre está aprobada.
alter table public.artifact_versions
  add constraint artifact_versions_current_approved check (not is_current or review_status = 'approved');

-- El creador ya no elige la versión actual ni toca versiones revisadas.
revoke update on public.artifact_versions from authenticated;
grant update (changelog_md, instructions_md) on public.artifact_versions to authenticated;

drop policy "Versiones visibles" on public.artifact_versions;
create policy "Versiones visibles" on public.artifact_versions
  for select to anon, authenticated
  using (
    (review_status = 'approved' and (select public.can_view_artifact(artifact_id)))
    or (select public.owns_artifact(artifact_id))
    or (select public.is_admin())
  );

drop policy "Creador añade versiones" on public.artifact_versions;
create policy "Creador añade versiones" on public.artifact_versions
  for insert to authenticated
  with check ((select public.owns_artifact(artifact_id)) and (select public.can_publish()));

drop policy "Creador edita versiones" on public.artifact_versions;
create policy "Creador edita versiones pendientes" on public.artifact_versions
  for update to authenticated
  using ((select public.owns_artifact(artifact_id)) and review_status = 'pending' and (select public.can_publish()))
  with check ((select public.owns_artifact(artifact_id)) and review_status = 'pending');

create policy "Creador borra versiones pendientes" on public.artifact_versions
  for delete to authenticated
  using ((select public.owns_artifact(artifact_id)) and review_status = 'pending');
grant delete on public.artifact_versions to authenticated;

-- Una versión nueva siempre entra pendiente y sin ser la actual.
create function public.artifact_versions_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  privileged boolean := (select auth.role()) = 'service_role' or public.is_admin()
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

create trigger artifact_versions_guard before insert on public.artifact_versions
  for each row execute function public.artifact_versions_guard();

-- ---------------------------------------------------------------------------
-- Artefactos: reglas del creador
-- ---------------------------------------------------------------------------
create or replace function public.artifacts_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  privileged boolean := (select auth.role()) = 'service_role' or public.is_admin()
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

-- Cambiar capturas o vídeo de un artefacto publicado también lo devuelve a revisión.
create function public.artifact_media_review() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  privileged boolean := (select auth.role()) = 'service_role' or public.is_admin();
  target uuid := coalesce(new.artifact_id, old.artifact_id);
begin
  if not privileged then
    update public.artifacts set status = 'pending_review'
     where id = target and status = 'approved';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger artifact_media_review after insert or update or delete on public.artifact_media
  for each row execute function public.artifact_media_review();

-- El catálogo (migración catalogo) protege «featured» con permisos de columna;
-- el guard lo refuerza. Las políticas pasan a exigir poder publicar.
drop policy "Creadores crean sus artefactos" on public.artifacts;
create policy "Creadores crean sus artefactos" on public.artifacts
  for insert to authenticated
  with check (creator_id = (select auth.uid()) and (select public.can_publish()));

drop policy "Creador o admin editan" on public.artifacts;
create policy "Creador o admin editan" on public.artifacts
  for update to authenticated
  using ((select public.is_admin()) or (creator_id = (select auth.uid()) and (select public.can_publish())))
  with check ((select public.is_admin()) or (creator_id = (select auth.uid()) and (select public.can_publish())));

drop policy "Creador añade medios" on public.artifact_media;
create policy "Creador añade medios" on public.artifact_media
  for insert to authenticated
  with check ((select public.owns_artifact(artifact_id)) and (select public.can_publish()));

-- Los bloqueados no valoran ni reportan.
drop policy "Solo compradores valoran" on public.reviews;
create policy "Solo compradores valoran" on public.reviews
  for insert to authenticated
  with check (buyer_id = (select auth.uid()) and (select public.has_entitlement(artifact_id))
              and not (select public.is_blocked()));

drop policy "Reportar" on public.reports;
create policy "Reportar" on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (select public.can_view_artifact(artifact_id))
              and not (select public.is_blocked()));

-- ---------------------------------------------------------------------------
-- Storage: subir exige poder publicar; el admin lee los paquetes para revisarlos.
-- ---------------------------------------------------------------------------
drop policy "Creadores suben archivos de sus artefactos" on storage.objects;
create policy "Creadores suben archivos de sus artefactos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('artifact-files', 'artifact-media', 'artifact-demos')
    and (select public.can_publish())
    and (select public.storage_owner_folder(name))
  );

create policy "Admin lee los paquetes para revisarlos" on storage.objects
  for select to authenticated
  using (bucket_id = 'artifact-files' and (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Acciones del admin (con auditoría)
-- ---------------------------------------------------------------------------
create function public.require_admin() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Solo el admin' using errcode = '42501';
  end if;
  return (select auth.uid());
end;
$$;

create function public.audit(action text, entity text, entity_id text, metadata jsonb default '{}')
returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, action, entity, entity_id, metadata)
  values ((select auth.uid()), action, entity, entity_id, coalesce(metadata, '{}'::jsonb))
$$;

-- Hace actual la versión aprobada más alta (por número de versión) del artefacto.
create function public.promote_latest_version(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  latest uuid;
begin
  select id into latest from public.artifact_versions
   where artifact_id = target and review_status = 'approved'
   order by string_to_array(version, '.')::int[] desc, created_at desc limit 1;
  if latest is null then return; end if;
  update public.artifact_versions set is_current = false where artifact_id = target and is_current and id <> latest;
  update public.artifact_versions set is_current = true where id = latest;
end;
$$;

create function public.admin_review_artifact(target uuid, approve boolean, reason text default null)
returns public.artifacts
language plpgsql security definer set search_path = '' as $$
declare
  a public.artifacts;
  pending uuid;
begin
  perform public.require_admin();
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
    if pending is not null then
      update public.artifact_versions
         set review_status = 'rejected', reviewed_at = now(), rejection_reason = trim(reason)
       where id = pending;
    end if;
    update public.artifacts set status = 'rejected', rejection_reason = trim(reason)
     where id = target returning * into a;
  end if;

  perform public.audit(case when approve then 'artifact.approve' else 'artifact.reject' end,
                       'artifact', target::text,
                       jsonb_build_object('reason', reason, 'version_id', pending));
  return a;
end;
$$;

-- Revisa una versión nueva de un artefacto ya publicado (sin ocultarlo mientras tanto).
create function public.admin_review_version(target uuid, approve boolean, reason text default null)
returns public.artifact_versions
language plpgsql security definer set search_path = '' as $$
declare
  v public.artifact_versions;
begin
  perform public.require_admin();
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

create function public.admin_set_featured(target uuid, value boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.artifacts set featured = value where id = target and status = 'approved';
  if not found then
    raise exception 'Solo se destacan artefactos publicados' using errcode = '22023';
  end if;
  perform public.audit('artifact.feature', 'artifact', target::text, jsonb_build_object('featured', value));
end;
$$;

-- Comisión propia (null = la general) y bloqueo de un usuario.
create function public.admin_update_user(target uuid, fee_bps integer, blocked boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_admin();
  p public.profiles;
begin
  if fee_bps is not null and (fee_bps < 0 or fee_bps > 10000) then
    raise exception 'La comisión va de 0 a 10000 puntos básicos' using errcode = '22023';
  end if;
  select * into p from public.profiles where id = target for update;
  if p.id is null then
    raise exception 'Usuario no encontrado' using errcode = 'P0002';
  end if;
  if blocked and (p.role = 'admin' or p.id = me) then
    raise exception 'No se puede bloquear a un admin' using errcode = '22023';
  end if;
  update public.profiles
     set custom_fee_bps = fee_bps,
         blocked_at = case when blocked then coalesce(blocked_at, now()) else null end
   where id = target;
  perform public.audit('user.update', 'profile', target::text,
                       jsonb_build_object('fee_bps', fee_bps, 'blocked', blocked,
                                          'previous_fee_bps', p.custom_fee_bps,
                                          'previously_blocked', p.blocked_at is not null));
end;
$$;

create function public.admin_update_settings(default_fee integer, founding_fee integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.platform_settings;
begin
  perform public.require_admin();
  if default_fee not between 0 and 10000 or founding_fee not between 0 and 10000 then
    raise exception 'La comisión va de 0 a 10000 puntos básicos' using errcode = '22023';
  end if;
  select * into s from public.platform_settings where id;
  update public.platform_settings set default_fee_bps = default_fee, founding_fee_bps = founding_fee where id;
  perform public.audit('settings.update', 'platform_settings', null,
                       jsonb_build_object('default_fee_bps', default_fee, 'founding_fee_bps', founding_fee,
                                          'previous_default_fee_bps', s.default_fee_bps,
                                          'previous_founding_fee_bps', s.founding_fee_bps));
end;
$$;

create function public.admin_resolve_report(target uuid, new_status public.report_status) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_admin();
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

-- El admin ve datos de gestión de los perfiles (comisión propia, bloqueo, país).
create function public.admin_list_users(search text default null, max_count integer default 100)
returns table (
  id uuid, username text, display_name text, role public.user_role, custom_fee_bps integer,
  blocked_at timestamptz, is_founding_creator boolean, creator_since timestamptz,
  creator_agreement_at timestamptz, created_at timestamptz, artifact_count bigint
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select p.id, p.username, p.display_name, p.role, p.custom_fee_bps, p.blocked_at,
           p.is_founding_creator, p.creator_since, p.creator_agreement_at, p.created_at,
           (select count(*) from public.artifacts a where a.creator_id = p.id)
      from public.profiles p
     where search is null or search = ''
        or p.username ilike '%' || search || '%' or p.display_name ilike '%' || search || '%'
     order by (p.role = 'buyer'), p.created_at desc
     limit least(greatest(coalesce(max_count, 100), 1), 500);
end;
$$;

-- Funciones internas: no se llaman por RPC.
revoke execute on function public.require_admin(), public.audit(text, text, text, jsonb),
  public.promote_latest_version(uuid) from public, anon, authenticated;

grant execute on function public.is_blocked(), public.can_publish() to anon, authenticated;
grant execute on function public.accept_creator_agreement(),
  public.admin_review_artifact(uuid, boolean, text), public.admin_review_version(uuid, boolean, text),
  public.admin_set_featured(uuid, boolean), public.admin_update_user(uuid, integer, boolean),
  public.admin_update_settings(integer, integer), public.admin_resolve_report(uuid, public.report_status),
  public.admin_list_users(text, integer)
  to authenticated;
