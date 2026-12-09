-- V6 (V2.0): biblioteca, versiones descargables, guía de instalación y
-- resultado declarado de la instalación (LIB-01, LIB-03, LIB-04, LIB-05,
-- LIB-06, POR-03).
--
-- · Cada versión guarda el texto de PROMPT.md y TESTS.md de su paquete, para
--   mostrarlos en la guía sin abrir el ZIP.
-- · Se descargan las versiones aprobadas o sustituidas que la licencia
--   incluye; nunca las pendientes, en cuarentena, rechazadas o retiradas.
-- · Qué actualizaciones entran en la licencia es la decisión D04. Mientras no
--   se tome, `updates_window_days` vale null: todas las actualizaciones
--   incluidas, como hasta ahora. Con un número, solo las versiones publicadas
--   hasta N días después de la compra.
-- · «Instalado correctamente» / «Necesito ayuda»: lo declara el comprador,
--   una vez por versión (se puede cambiar). Descargar no cuenta como instalar.

-- 1. Textos de la guía ---------------------------------------------------------

alter table public.artifact_versions
  add column prompt_md text check (char_length(prompt_md) <= 20000),
  add column tests_md text check (char_length(tests_md) <= 20000);
comment on column public.artifact_versions.prompt_md is 'Contenido de PROMPT.md del paquete (guía de instalación).';
comment on column public.artifact_versions.tests_md is 'Contenido de TESTS.md del paquete (prueba inicial).';
grant insert (prompt_md, tests_md) on public.artifact_versions to authenticated;

-- 2. Actualizaciones incluidas (D04) -------------------------------------------

alter table public.platform_settings
  add column updates_window_days integer
    check (updates_window_days is null or updates_window_days between 0 and 3650);
comment on column public.platform_settings.updates_window_days is
  'Días tras la compra en que las versiones nuevas entran en la licencia. Null = todas (pendiente de D04).';

-- Fecha de publicación de una versión: su primera aprobación.
create function public.version_released_at(target uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select min(e.created_at) from public.artifact_version_events e
      where e.version_id = target and e.to_status = 'approved'),
    (select v.created_at from public.artifact_versions v where v.id = target)
  )
$$;

-- ¿Puede la persona con sesión descargar esta versión?
-- 'ok', 'no_access', 'unavailable' (estado no descargable) o 'not_included' (fuera de la licencia).
create function public.version_access(target uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  v public.artifact_versions;
  owner uuid;
  granted timestamptz;
  window_days integer;
begin
  select * into v from public.artifact_versions where id = target;
  if v.id is null or me is null then
    return 'no_access';
  end if;
  select a.creator_id into owner from public.artifacts a where a.id = v.artifact_id;
  select e.granted_at into granted from public.entitlements e
   where e.buyer_id = me and e.artifact_id = v.artifact_id;
  if granted is null and owner is distinct from me then
    return 'no_access';
  end if;
  if v.review_status not in ('approved', 'superseded') then
    return 'unavailable';
  end if;
  if owner = me then
    return 'ok';
  end if;
  select s.updates_window_days into window_days from public.platform_settings s where s.id;
  if window_days is not null
     and public.version_released_at(v.id) > granted + make_interval(days => window_days) then
    return 'not_included';
  end if;
  return 'ok';
end;
$$;

-- Resultado declarado de la instalación (LIB-06): una fila por persona y versión.
create type public.install_result as enum ('installed', 'needs_help');

create table public.install_reports (
  user_id uuid not null references public.profiles (id) on delete cascade,
  version_id uuid not null references public.artifact_versions (id) on delete cascade,
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  result public.install_result not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, version_id)
);
create index install_reports_artifact_idx on public.install_reports (artifact_id);
alter table public.install_reports enable row level security;
grant select on public.install_reports to authenticated;
create policy "Ver mis instalaciones" on public.install_reports
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- 3. Descarga: ahora se puede elegir versión (LIB-04) y devuelve la huella -----

drop function public.request_download(uuid);

create function public.request_download(target uuid, wanted text default null)
returns table (file_path text, version text, file_size bigint, slug text, sha256 text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := (select auth.uid());
  v public.artifact_versions;
  recent integer;
  access text;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if not exists (select 1 from public.entitlements e where e.buyer_id = me and e.artifact_id = target)
     and not exists (select 1 from public.artifacts a where a.id = target and a.creator_id = me) then
    raise exception 'No tienes este artefacto' using errcode = '42501';
  end if;
  select count(*) into recent from public.downloads d
   where d.user_id = me and d.created_at > now() - interval '1 hour';
  if recent >= 20 then
    raise exception 'Has hecho muchas descargas seguidas. Inténtalo dentro de un rato.' using errcode = '53400';
  end if;

  if wanted is not null then
    select * into v from public.artifact_versions av
     where av.artifact_id = target and av.version = wanted;
  else
    -- La más reciente que la licencia incluye: la actual si entra.
    select * into v from public.artifact_versions av
     where av.artifact_id = target and public.version_access(av.id) = 'ok'
     order by av.is_current desc, av.created_at desc
     limit 1;
  end if;
  if v.id is null then
    raise exception 'Este artefacto no tiene ninguna versión disponible' using errcode = 'P0002';
  end if;
  access := public.version_access(v.id);
  if access = 'not_included' then
    raise exception 'Esta versión no está incluida en tu licencia' using errcode = 'AR403';
  elsif access <> 'ok' then
    raise exception 'Esta versión no se puede descargar' using errcode = 'P0002';
  end if;

  insert into public.downloads (user_id, artifact_version_id) values (me, v.id);
  return query select v.file_path, v.version, v.file_size, a.slug, v.sha256
                 from public.artifacts a where a.id = target;
end;
$$;

-- 4. Biblioteca (LIB-01) ---------------------------------------------------------
-- Por artefacto: la versión que le toca (la más reciente incluida), si hay
-- una más nueva fuera de su licencia y si alguna que descargó se retiró.

drop function public.my_library();

create function public.my_library()
returns table (
  artifact_id uuid, slug text, title text, tagline text, cover_path text,
  license public.license_type, claude_share_url text, status public.artifact_status,
  creator_name text, granted_at timestamptz, order_id uuid,
  current_version text, current_version_at timestamptz, file_size bigint,
  instructions_md text, changelog_md text, last_downloaded_version text, last_downloaded_at timestamptz,
  version_id uuid, sha256 text, newer_not_included boolean,
  withdrawn_version text, withdrawn_reason text
)
language sql stable security definer set search_path = '' as $$
  select a.id, a.slug, a.title, a.tagline, a.cover_path, a.license_type, a.claude_share_url, a.status,
         coalesce(p.display_name, p.username), e.granted_at, e.order_id,
         v.version, v.created_at, v.file_size, v.instructions_md, v.changelog_md,
         last.version, last.created_at,
         v.id, v.sha256,
         exists (
           select 1 from public.artifact_versions n
            where n.artifact_id = a.id and n.is_current and n.id is distinct from v.id
              and public.version_access(n.id) = 'not_included'
         ),
         wd.version, wd.reason
    from public.entitlements e
    join public.artifacts a on a.id = e.artifact_id
    join public.profiles p on p.id = a.creator_id
    left join lateral (
      select av.* from public.artifact_versions av
       where av.artifact_id = a.id and public.version_access(av.id) = 'ok'
       order by av.is_current desc, av.created_at desc
       limit 1
    ) v on true
    left join lateral (
      select lv.version, d.created_at
        from public.downloads d join public.artifact_versions lv on lv.id = d.artifact_version_id
       where d.user_id = e.buyer_id and lv.artifact_id = a.id
       order by d.created_at desc limit 1
    ) last on true
    left join lateral (
      select wv.version, ev.reason
        from public.artifact_versions wv
        join public.artifact_version_events ev on ev.version_id = wv.id and ev.to_status = 'withdrawn'
       where wv.artifact_id = a.id and wv.review_status = 'withdrawn'
         and exists (select 1 from public.downloads d
                      where d.user_id = e.buyer_id and d.artifact_version_id = wv.id)
       order by ev.reason is null, ev.created_at desc limit 1
    ) wd on true
   where e.buyer_id = (select auth.uid())
   order by e.granted_at desc
$$;

-- Ficha de un artefacto de la biblioteca: guía y versiones (LIB-03, LIB-04).
create function public.my_library_item(target uuid)
returns table (
  version_id uuid, version text, released_at timestamptz, is_current boolean,
  review_status public.review_status, access text, file_size bigint, sha256 text,
  changelog_md text, instructions_md text, prompt_md text, tests_md text,
  downloaded boolean, install_result text
)
language sql stable security definer set search_path = '' as $$
  select v.id, v.version, public.version_released_at(v.id), v.is_current,
         v.review_status, public.version_access(v.id), v.file_size, v.sha256,
         v.changelog_md, v.instructions_md, v.prompt_md, v.tests_md,
         exists (select 1 from public.downloads d
                  where d.user_id = (select auth.uid()) and d.artifact_version_id = v.id),
         (select r.result::text from public.install_reports r
           where r.user_id = (select auth.uid()) and r.version_id = v.id)
    from public.artifact_versions v
   where v.artifact_id = target
     and v.review_status in ('approved', 'superseded', 'withdrawn')
     and public.version_access(v.id) <> 'no_access'
     -- Una retirada solo se lista a quien la descargó (para avisarle).
     and (v.review_status <> 'withdrawn' or exists (
           select 1 from public.downloads d
            where d.user_id = (select auth.uid()) and d.artifact_version_id = v.id))
   order by v.created_at desc
$$;

-- 5. Resultado declarado de la instalación (LIB-06) ------------------------------

-- Solo quien compró y descargó esa versión puede declarar el resultado.
create function public.report_install(target uuid, outcome public.install_result)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  art uuid;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  select v.artifact_id into art from public.artifact_versions v where v.id = target;
  if art is null
     or not exists (select 1 from public.entitlements e where e.buyer_id = me and e.artifact_id = art)
     or not exists (select 1 from public.downloads d where d.user_id = me and d.artifact_version_id = target) then
    raise exception 'Descarga primero esta versión' using errcode = '42501';
  end if;
  insert into public.install_reports (user_id, version_id, artifact_id, result)
  values (me, target, art, outcome)
  on conflict (user_id, version_id)
  do update set result = excluded.result, updated_at = now();
end;
$$;

-- Resumen por versión para el creador y el admin: quién descargó, quién
-- respondió y qué. «Sin respuesta» = descargas − respuestas.
create function public.install_stats(target uuid)
returns table (version text, downloaders bigint, installed bigint, needs_help bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.artifacts a
                  where a.id = target and (a.creator_id = (select auth.uid()) or public.is_admin())) then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  return query
    select v.version,
           (select count(distinct d.user_id) from public.downloads d
             join public.entitlements e on e.buyer_id = d.user_id and e.artifact_id = v.artifact_id
            where d.artifact_version_id = v.id),
           (select count(*) from public.install_reports r where r.version_id = v.id and r.result = 'installed'),
           (select count(*) from public.install_reports r where r.version_id = v.id and r.result = 'needs_help')
      from public.artifact_versions v
     where v.artifact_id = target and v.review_status in ('approved', 'superseded', 'withdrawn')
     order by v.created_at desc;
end;
$$;

-- 6. Ajuste de actualizaciones (admin) ---------------------------------------------

create function public.admin_update_library_settings(window_days integer)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.platform_settings set updates_window_days = window_days, updated_at = now() where id;
  perform public.audit('library.settings', 'platform_settings', 'true',
                       jsonb_build_object('updates_window_days', window_days));
end;
$$;

revoke execute on function public.version_released_at(uuid), public.version_access(uuid),
  public.request_download(uuid, text), public.my_library(), public.my_library_item(uuid),
  public.report_install(uuid, public.install_result), public.install_stats(uuid),
  public.admin_update_library_settings(integer)
  from public, anon;
grant execute on function public.request_download(uuid, text), public.my_library(),
  public.my_library_item(uuid), public.report_install(uuid, public.install_result),
  public.install_stats(uuid), public.admin_update_library_settings(integer)
  to authenticated;
