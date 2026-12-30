-- B-01 (auditoría 30/12/2026): lo aprobado no se sustituye.
--
-- Las reglas de Storage solo miraban si la carpeta era del creador. Con la clave
-- pública podía cambiar el ZIP de una versión ya aprobada, o la portada, sin
-- pasar otra vez por revisión, y borrar un paquete ya vendido.
--
-- · Cambiar un archivo: solo un paquete aún sin registrar (es lo que hace la
--   subida al guardar el ZIP definitivo). Imágenes y demos no se cambian nunca:
--   se sube otro archivo, y eso devuelve el artefacto a revisión.
-- · Borrar: paquetes sin registrar o de una versión pendiente; imágenes y demos
--   que no use un artefacto que ya salió del borrador.

create function public.storage_file_registered(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.artifact_versions v where v.file_path = object_name)
$$;

create function public.storage_file_deletable(bucket text, object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case bucket
    when 'artifact-files' then not exists (
      select 1 from public.artifact_versions v
       where v.file_path = object_name and v.review_status <> 'pending')
    when 'artifact-demos' then not exists (
      select 1 from public.artifacts a
       where a.demo_path = object_name and a.status <> 'draft')
    when 'artifact-media' then not exists (
      select 1 from public.artifacts a
       where a.status <> 'draft'
         and (a.cover_path = object_name
              or exists (select 1 from public.artifact_media m
                          where m.artifact_id = a.id and m.path = object_name)))
    else false
  end
$$;
revoke execute on function public.storage_file_registered(text),
  public.storage_file_deletable(text, text) from public, anon;
grant execute on function public.storage_file_registered(text),
  public.storage_file_deletable(text, text) to authenticated;

create index artifact_versions_file_path_idx on public.artifact_versions (file_path);

drop policy "Creadores gestionan archivos de sus artefactos" on storage.objects;
create policy "Creadores gestionan archivos de sus artefactos" on storage.objects
  for update to authenticated
  using (bucket_id = 'artifact-files' and (select public.storage_owner_folder(name))
         and not (select public.storage_file_registered(name)))
  with check (bucket_id = 'artifact-files' and (select public.storage_owner_folder(name))
              and not (select public.storage_file_registered(name)));

drop policy "Creadores borran archivos de sus artefactos" on storage.objects;
create policy "Creadores borran archivos de sus artefactos" on storage.objects
  for delete to authenticated
  using (bucket_id in ('artifact-files', 'artifact-media', 'artifact-demos')
         and (select public.storage_owner_folder(name))
         and (select public.storage_file_deletable(bucket_id, name)));

-- Storage necesita leer la fila para borrarla: sin esto, las imágenes y demos
-- sustituidas se quedaban guardadas para siempre.
create policy "Creador ve sus imágenes y demos" on storage.objects
  for select to authenticated
  using (bucket_id in ('artifact-media', 'artifact-demos') and (select public.storage_owner_folder(name)));
