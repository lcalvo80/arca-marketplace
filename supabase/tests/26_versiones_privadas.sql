-- C26: el contenido del paquete (guías, manifiesto y ruta del ZIP) no se lee
-- por la API pública; el creador y moderación sí, con version_private_fields().
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('23a00000-0000-4000-a000-000000000001', 'creadora.priv@example.com', '{}'),
  ('23a00000-0000-4000-a000-000000000002', 'curiosa.priv@example.com', '{}');
update public.profiles set role = 'creator' where id = '23a00000-0000-4000-a000-000000000001';

set local session_replication_role = replica; -- prepara el caso sin disparadores
insert into public.artifacts (id, creator_id, slug, title, status, price_cents)
values ('23a00000-0000-4000-a000-0000000000a1', '23a00000-0000-4000-a000-000000000001',
        'priv-de-pago', 'Privado de pago', 'approved', 900);
insert into public.artifact_versions (id, artifact_id, version, file_path, file_size, sha256,
                                      review_status, is_current, prompt_md, instructions_md, tests_md)
values ('23a00000-0000-4000-a000-0000000000b1', '23a00000-0000-4000-a000-0000000000a1', '1.0.0',
        '23a00000-0000-4000-a000-000000000001/x/1.0.0.zip', 100, repeat('a', 64),
        'approved', true, 'SECRETO', 'INSTRUCCIONES', 'PRUEBAS');
set local session_replication_role = origin;

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end;
$$;

-- Visitante sin cuenta: ve la versión publicada, pero no su contenido.
set local role anon;
select pg_temp.check((select count(*) = 1 from public.artifact_versions
                       where id = '23a00000-0000-4000-a000-0000000000b1'),
  'la versión publicada sigue visible (historial de la ficha)');
do $$ begin
  perform prompt_md from public.artifact_versions;
  raise exception 'FALLO: un visitante lee PROMPT.md';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform instructions_md, tests_md, file_path, manifest_json from public.artifact_versions;
  raise exception 'FALLO: un visitante lee el contenido del paquete';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.version_private_fields(array['23a00000-0000-4000-a000-0000000000a1'::uuid]);
  raise exception 'FALLO: un visitante usa version_private_fields';
exception when insufficient_privilege then null; end $$;
reset role;

-- Otra persona con sesión: tampoco.
select pg_temp.as_user('23a00000-0000-4000-a000-000000000002');
do $$ begin
  perform prompt_md from public.artifact_versions;
  raise exception 'FALLO: un usuario cualquiera lee PROMPT.md';
exception when insufficient_privilege then null; end $$;
select pg_temp.check((select count(*) = 0 from public.version_private_fields(
                       array['23a00000-0000-4000-a000-0000000000a1'::uuid])),
  'lo ajeno no aparece en version_private_fields');
reset role;

-- La creadora lee lo suyo.
select pg_temp.as_user('23a00000-0000-4000-a000-000000000001');
select pg_temp.check((select prompt_md = 'SECRETO' and instructions_md = 'INSTRUCCIONES'
                             and file_path like '%1.0.0.zip'
                        from public.version_private_fields(array['23a00000-0000-4000-a000-0000000000a1'::uuid])),
  'la creadora lee el contenido de su versión');
reset role;

-- Ninguna función de administración la puede llamar un visitante.
select pg_temp.check((select count(*) = 0 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                       where n.nspname = 'public' and p.proname like 'admin\_%'
                         and has_function_privilege('anon', p.oid, 'execute')),
  'un visitante no puede llamar a funciones admin_*');

rollback;
