-- Fase 2 · Storage. Cada archivo vive bajo una carpeta con el id de su dueño:
--   <user_id>/<artifact_id>/<archivo>   (avatars: <user_id>/<archivo>)
-- artifact-files es privado: solo se descarga con URL firmada de 5 min que genera
-- el servidor tras comprobar el entitlement.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('artifact-files', 'artifact-files', false, 20971520, array[
    'text/html', 'text/plain', 'text/javascript', 'application/javascript', 'text/jsx', 'text/tsx',
    'application/typescript', 'application/zip', 'application/x-zip-compressed', 'application/octet-stream'
  ]),
  ('artifact-media', 'artifact-media', true, 10485760, array[
    'image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm'
  ]),
  ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/avif']),
  ('artifact-demos', 'artifact-demos', true, 5242880, array['text/html'])
on conflict (id) do nothing;

-- ¿La primera carpeta de la ruta es el usuario que sube?
create function public.storage_owner_folder(object_name text) returns boolean
language sql stable set search_path = '' as $$
  select (storage.foldername(object_name))[1] = (select auth.uid())::text
$$;
grant execute on function public.storage_owner_folder(text) to authenticated;

-- Subir, cambiar y borrar: solo en tu carpeta. Los creadores para artefactos; todos para su avatar.
create policy "Creadores suben archivos de sus artefactos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('artifact-files', 'artifact-media', 'artifact-demos')
    and (select public.is_creator())
    and (select public.storage_owner_folder(name))
  );

create policy "Creadores gestionan archivos de sus artefactos" on storage.objects
  for update to authenticated
  using (bucket_id in ('artifact-files', 'artifact-media', 'artifact-demos') and (select public.storage_owner_folder(name)))
  with check (bucket_id in ('artifact-files', 'artifact-media', 'artifact-demos') and (select public.storage_owner_folder(name)));

create policy "Creadores borran archivos de sus artefactos" on storage.objects
  for delete to authenticated
  using (bucket_id in ('artifact-files', 'artifact-media', 'artifact-demos') and (select public.storage_owner_folder(name)));

-- El creador puede listar sus propios paquetes privados (para el panel); nadie más.
create policy "Creador ve sus paquetes privados" on storage.objects
  for select to authenticated
  using (bucket_id = 'artifact-files' and (select public.storage_owner_folder(name)));

create policy "Cada usuario sube su avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (select public.storage_owner_folder(name)));

create policy "Cada usuario cambia su avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (select public.storage_owner_folder(name)))
  with check (bucket_id = 'avatars' and (select public.storage_owner_folder(name)));

create policy "Cada usuario borra su avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (select public.storage_owner_folder(name)));
