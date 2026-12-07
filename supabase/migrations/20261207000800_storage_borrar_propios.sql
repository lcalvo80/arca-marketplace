-- Cada usuario puede ver (y por tanto borrar o sustituir) sus propios archivos
-- de los buckets públicos.
--
-- Supabase Storage solo borra o sobrescribe un archivo si quien lo pide también
-- puede leerlo con una política SELECT. Los buckets públicos (demos, medios y
-- avatares) se sirven por su URL pública sin necesidad de esa política, así que
-- no la tenían: al quitar una captura, cambiar la portada o la demo, el archivo
-- viejo no se borraba y se quedaba ocupando espacio.
--
-- Solo se ven los archivos de la propia carpeta (la primera carpeta de la ruta
-- es el id del usuario), igual que en las demás políticas de Storage.

create policy "Cada usuario ve sus archivos públicos" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('artifact-media', 'artifact-demos', 'avatars')
    and (select public.storage_owner_folder(name))
  );
