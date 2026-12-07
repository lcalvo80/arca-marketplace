-- Fase 6: biblioteca, descargas y licencias.
--
-- Descargar: request_download comprueba el acceso y el límite (20 por hora),
-- registra la descarga y devuelve la ruta del paquete. El registro abre durante
-- 5 minutos el permiso de Storage para firmar la URL de ese archivo: sin pasar
-- por request_download no hay forma de leer un paquete ajeno.

-- ¿Puede la persona con sesión leer este paquete? Solo si acaba de pedir su descarga.
create function public.storage_download_allowed(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.downloads d
      join public.artifact_versions v on v.id = d.artifact_version_id
     where v.file_path = object_name
       and d.user_id = (select auth.uid())
       and d.created_at > now() - interval '5 minutes'
  )
$$;

create policy "Descarga recién solicitada" on storage.objects
  for select to authenticated
  using (bucket_id = 'artifact-files' and (select public.storage_download_allowed(name)));

create function public.request_download(target uuid)
returns table (file_path text, version text, file_size bigint, slug text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := (select auth.uid());
  v public.artifact_versions;
  recent integer;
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
  select * into v from public.artifact_versions where artifact_id = target and is_current;
  if v.id is null then
    raise exception 'Este artefacto no tiene ninguna versión disponible' using errcode = 'P0002';
  end if;
  insert into public.downloads (user_id, artifact_version_id) values (me, v.id);
  return query select v.file_path, v.version, v.file_size, a.slug
                 from public.artifacts a where a.id = target;
end;
$$;

-- Biblioteca de la persona con sesión: lo que tiene, aunque el artefacto se haya archivado.
create function public.my_library()
returns table (
  artifact_id uuid, slug text, title text, tagline text, cover_path text,
  license public.license_type, claude_share_url text, status public.artifact_status,
  creator_name text, granted_at timestamptz, order_id uuid,
  current_version text, current_version_at timestamptz, file_size bigint,
  instructions_md text, changelog_md text, last_downloaded_version text, last_downloaded_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select a.id, a.slug, a.title, a.tagline, a.cover_path, a.license_type, a.claude_share_url, a.status,
         coalesce(p.display_name, p.username), e.granted_at, e.order_id,
         v.version, v.created_at, v.file_size, v.instructions_md, v.changelog_md,
         last.version, last.created_at
    from public.entitlements e
    join public.artifacts a on a.id = e.artifact_id
    join public.profiles p on p.id = a.creator_id
    left join public.artifact_versions v on v.artifact_id = a.id and v.is_current
    left join lateral (
      select lv.version, d.created_at
        from public.downloads d join public.artifact_versions lv on lv.id = d.artifact_version_id
       where d.user_id = e.buyer_id and lv.artifact_id = a.id
       order by d.created_at desc limit 1
    ) last on true
   where e.buyer_id = (select auth.uid())
   order by e.granted_at desc
$$;

-- Datos para el certificado de licencia (solo de lo que la persona tiene).
create function public.my_license(target uuid)
returns table (
  buyer_name text, buyer_email text, title text, slug text, creator_name text,
  license public.license_type, granted_at timestamptz, order_id uuid
)
language sql stable security definer set search_path = '' as $$
  select coalesce(b.display_name, b.username), u.email::text, a.title, a.slug,
         coalesce(c.display_name, c.username), a.license_type, e.granted_at, e.order_id
    from public.entitlements e
    join public.profiles b on b.id = e.buyer_id
    join auth.users u on u.id = e.buyer_id
    join public.artifacts a on a.id = e.artifact_id
    join public.profiles c on c.id = a.creator_id
   where e.buyer_id = (select auth.uid()) and e.artifact_id = target
$$;

revoke execute on function public.storage_download_allowed(text), public.request_download(uuid),
  public.my_library(), public.my_license(uuid) from public, anon;
grant execute on function public.storage_download_allowed(text), public.request_download(uuid),
  public.my_library(), public.my_license(uuid) to authenticated;
