-- Especificación V2.0, PKG-01/02/03 (ADR 0008): paquete ZIP con manifiesto v1.
-- * Cada versión guarda el manifiesto definitivo que Arca genera al montar el
--   paquete (el mismo manifest.json que va dentro del ZIP).
-- * El ZIP puede ocupar hasta 25 MB comprimido (antes 20 MB).

alter table public.artifact_versions
  add column manifest_json jsonb
    check (manifest_json is null or jsonb_typeof(manifest_json) = 'object');

comment on column public.artifact_versions.manifest_json is
  'Manifiesto v1 generado por Arca (PKG-02). Nulo en versiones anteriores a la V2.0.';

-- El creador lo escribe al subir la versión, igual que el hash.
grant insert (manifest_json) on public.artifact_versions to authenticated;

-- Límite de 25 MB en la tabla y en el bucket privado de paquetes (PKG-03).
alter table public.artifact_versions
  drop constraint artifact_versions_file_size_check;
alter table public.artifact_versions
  add constraint artifact_versions_file_size_check
    check (file_size > 0 and file_size <= 26214400);

update storage.buckets set file_size_limit = 26214400 where id = 'artifact-files';
