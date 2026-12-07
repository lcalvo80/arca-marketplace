-- Fase 6: biblioteca, descargas con límite y licencias.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-4000-a000-000000000001', 'autora@example.com', '{}'),
  ('a0000000-0000-4000-a000-000000000002', 'lectora@example.com', '{}'),
  ('a0000000-0000-4000-a000-000000000003', 'curiosa@example.com', '{}');
update public.profiles set role = 'creator' where id = 'a0000000-0000-4000-a000-000000000001';
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at, license_type) values
  ('b0000000-0000-4000-a000-000000000001', 'a0000000-0000-4000-a000-000000000001', 'libro', 'Libro de recetas', 500, 'approved', now(), 'commercial');
insert into public.artifact_versions (id, artifact_id, version, file_path, file_size, sha256, review_status, is_current, instructions_md) values
  ('c0000000-0000-4000-a000-000000000001', 'b0000000-0000-4000-a000-000000000001', '1.0.0',
   'a0000000-0000-4000-a000-000000000001/b0000000-0000-4000-a000-000000000001/v1.zip', 100, repeat('a', 64), 'approved', true, 'Descomprime y abre index.html.');
insert into storage.objects (bucket_id, name) values
  ('artifact-files', 'a0000000-0000-4000-a000-000000000001/b0000000-0000-4000-a000-000000000001/v1.zip');
insert into public.entitlements (buyer_id, artifact_id) values
  ('a0000000-0000-4000-a000-000000000002', 'b0000000-0000-4000-a000-000000000001');

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;

-- ---------- Sin acceso ----------
select pg_temp.as_user('a0000000-0000-4000-a000-000000000003');
do $$ begin
  perform * from public.request_download('b0000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: sin comprarlo no se descarga';
exception when insufficient_privilege then null; end $$;
select pg_temp.check((select count(*) = 0 from storage.objects where bucket_id = 'artifact-files'), 'no ve el paquete');
select pg_temp.check((select count(*) = 0 from public.my_library()), 'su biblioteca está vacía');
select pg_temp.check((select count(*) = 0 from public.my_license('b0000000-0000-4000-a000-000000000001')), 'sin licencia');
reset role;

-- ---------- Con acceso ----------
select pg_temp.as_user('a0000000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) = 0 from storage.objects where bucket_id = 'artifact-files'),
  'antes de pedir la descarga no ve el paquete');
select pg_temp.check((select current_version = '1.0.0' and last_downloaded_version is null and license = 'commercial'
                             and instructions_md is not null
                        from public.my_library()), 'biblioteca con versión actual e instrucciones');
select pg_temp.check((select version = '1.0.0' and slug = 'libro' and file_path like '%/v1.zip'
                        from public.request_download('b0000000-0000-4000-a000-000000000001')), 'descarga concedida');
select pg_temp.check((select count(*) = 1 from storage.objects where bucket_id = 'artifact-files'),
  'tras pedirla puede firmar la URL de ese paquete');
select pg_temp.check((select count(*) = 1 from public.downloads), 'la descarga queda registrada');
select pg_temp.check((select last_downloaded_version = '1.0.0' from public.my_library()), 'recuerda la versión descargada');
select pg_temp.check((select buyer_email = 'lectora@example.com' and title = 'Libro de recetas' and license = 'commercial'
                        from public.my_license('b0000000-0000-4000-a000-000000000001')), 'datos de la licencia');
do $$ begin
  insert into public.downloads (user_id, artifact_version_id)
  values (auth.uid(), 'c0000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: nadie registra descargas a mano';
exception when insufficient_privilege then null; end $$;
reset role;

-- El permiso caduca a los 5 minutos.
update public.downloads set created_at = now() - interval '6 minutes';
select pg_temp.as_user('a0000000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) = 0 from storage.objects where bucket_id = 'artifact-files'), 'el permiso caduca');
reset role;

-- ---------- Versión nueva ----------
update public.artifact_versions set is_current = false where id = 'c0000000-0000-4000-a000-000000000001';
insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256, review_status, is_current) values
  ('b0000000-0000-4000-a000-000000000001', '1.1.0', 'a0000000-0000-4000-a000-000000000001/b0000000-0000-4000-a000-000000000001/v2.zip',
   120, repeat('b', 64), 'approved', true);
select pg_temp.as_user('a0000000-0000-4000-a000-000000000002');
select pg_temp.check((select current_version = '1.1.0' and last_downloaded_version = '1.0.0' from public.my_library()),
  'avisa de la versión nueva');
reset role;

-- Archivado: lo comprado sigue en la biblioteca.
update public.artifacts set status = 'archived' where id = 'b0000000-0000-4000-a000-000000000001';
select pg_temp.as_user('a0000000-0000-4000-a000-000000000002');
select pg_temp.check((select status = 'archived' from public.my_library()), 'sigue en la biblioteca aunque se archive');

-- ---------- Límite: 20 por hora ----------
reset role;
insert into public.downloads (user_id, artifact_version_id)
select 'a0000000-0000-4000-a000-000000000002', 'c0000000-0000-4000-a000-000000000001' from generate_series(1, 19);
select pg_temp.as_user('a0000000-0000-4000-a000-000000000002');
do $$ begin
  perform * from public.request_download('b0000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: más de 20 descargas por hora';
exception when sqlstate '53400' then null; end $$;
reset role;

-- La autora descarga lo suyo sin comprarlo.
select pg_temp.as_user('a0000000-0000-4000-a000-000000000001');
select pg_temp.check((select version = '1.1.0' from public.request_download('b0000000-0000-4000-a000-000000000001')),
  'la creadora descarga su artefacto');
reset role;

rollback;
