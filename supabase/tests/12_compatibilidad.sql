-- V5 (POR-02, MOD-03): matriz de compatibilidad por versión.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('12a00000-0000-4000-a000-000000000001', 'compat.creadora@example.com', '{}'),
  ('12a00000-0000-4000-a000-000000000002', 'compat.admin@example.com', '{}'),
  ('12a00000-0000-4000-a000-000000000003', 'compat.compradora@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now(),
       stripe_account_id = 'acct_prueba', charges_enabled = true
 where id = '12a00000-0000-4000-a000-000000000001';
update public.profiles set role = 'admin' where id = '12a00000-0000-4000-a000-000000000002';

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
create function pg_temp.state(combo text) returns text language sql as $$
  select state from public.version_compatibility('12c00000-0000-4000-a000-000000000001')
   where client || '/' || plan = combo
$$;

insert into public.artifacts (id, creator_id, slug, title, status, price_cents)
values ('12b00000-0000-4000-a000-000000000001', '12a00000-0000-4000-a000-000000000001',
        'compatibilidad', 'Compatibilidad', 'approved', 900);
insert into public.artifact_versions (id, artifact_id, version, file_path, file_size, sha256, review_status, is_current)
values ('12c00000-0000-4000-a000-000000000001', '12b00000-0000-4000-a000-000000000001', '1.0.0',
        'x/1.zip', 10, repeat('a', 64), 'approved', true);

-- Esta prueba define sus propias combinaciones: se quitan las de D02.
delete from public.compatibility_targets;

-- ---------- Combinaciones: solo el admin ----------
select pg_temp.as_user('12a00000-0000-4000-a000-000000000001');
do $$ begin
  perform public.admin_save_compat_target(null, 'Web', 'Pro', '', true, 0::smallint);
  raise exception 'FALLO: una creadora no define combinaciones';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('12a00000-0000-4000-a000-000000000002');
select public.admin_save_compat_target(null, 'Web', 'Pro', '', true, 0::smallint);
select public.admin_save_compat_target(null, 'Móvil', 'Free', '', true, 1::smallint);
select public.admin_save_compat_target(null, 'Escritorio', 'Max', '', true, 2::smallint);
reset role;

-- ---------- Sin probar: nada es compatible ----------
select pg_temp.check(pg_temp.state('Web/Pro') = 'untested', 'sin pruebas, sin probar');
select pg_temp.check(not public.artifact_has_valid_compat('12b00000-0000-4000-a000-000000000001'), 'sin pruebas no hay sello');

-- ---------- Registrar pruebas ----------
select pg_temp.as_user('12a00000-0000-4000-a000-000000000001');
do $$ begin
  perform public.admin_record_compat_test('12c00000-0000-4000-a000-000000000001',
    (select id from public.compatibility_targets where plan = 'Pro'), 'tested');
  raise exception 'FALLO: una creadora no registra pruebas';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.compatibility_tests (version_id, target_id, result, zip_sha256)
  values ('12c00000-0000-4000-a000-000000000001', 1, 'tested', repeat('a', 64));
  raise exception 'FALLO: las pruebas no se insertan a mano';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('12a00000-0000-4000-a000-000000000002');
select public.admin_record_compat_test('12c00000-0000-4000-a000-000000000001',
  (select id from public.compatibility_targets where plan = 'Pro'), 'tested', null, 'https://example.com/video', 6::smallint);
do $$ begin
  perform public.admin_record_compat_test('12c00000-0000-4000-a000-000000000001',
    (select id from public.compatibility_targets where plan = 'Free'), 'failed', 'mal');
  raise exception 'FALLO: un fallo necesita descripción';
exception when invalid_parameter_value then null; end $$;
select public.admin_record_compat_test('12c00000-0000-4000-a000-000000000001',
  (select id from public.compatibility_targets where plan = 'Free'), 'failed', 'No permite adjuntar el ZIP en móvil.');
reset role;
select pg_temp.check(pg_temp.state('Web/Pro') = 'tested', 'probado en web');
select pg_temp.check(pg_temp.state('Móvil/Free') = 'failed', 'falla en móvil');
select pg_temp.check(pg_temp.state('Escritorio/Max') = 'untested', 'escritorio sin probar');
select pg_temp.check(
  (select zip_sha256 = repeat('a', 64) from public.compatibility_tests
    where version_id = '12c00000-0000-4000-a000-000000000001' limit 1),
  'la prueba guarda el hash del ZIP de la versión');

-- ---------- Caducidad ----------
update public.compatibility_tests set tested_at = now() - interval '31 days'
 where target_id = (select id from public.compatibility_targets where plan = 'Pro');
select pg_temp.check(pg_temp.state('Web/Pro') = 'stale', 'a los 31 días caduca');
select pg_temp.check(not public.artifact_has_valid_compat('12b00000-0000-4000-a000-000000000001'), 'caducado no da sello');
-- Una prueba nueva lo renueva; una fallida posterior lo anula.
select pg_temp.as_user('12a00000-0000-4000-a000-000000000002');
select public.admin_record_compat_test('12c00000-0000-4000-a000-000000000001',
  (select id from public.compatibility_targets where plan = 'Pro'), 'tested');
reset role;
select pg_temp.check(public.artifact_has_valid_compat('12b00000-0000-4000-a000-000000000001'), 'renovada, vuelve a tener sello');

-- ---------- Público ----------
select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
select pg_temp.check(
  (select count(*) from public.version_compatibility('12c00000-0000-4000-a000-000000000001')) = 3,
  'el público ve la matriz de una versión publicada');
reset role;

-- ---------- Interruptor de venta (D02) ----------
select pg_temp.check(public.artifact_purchasable('12b00000-0000-4000-a000-000000000001'), 'con el interruptor apagado se vende');
update public.platform_settings set compat_required_for_sale = true;
select pg_temp.check(public.artifact_purchasable('12b00000-0000-4000-a000-000000000001'), 'con prueba vigente se vende');
select pg_temp.as_user('12a00000-0000-4000-a000-000000000002');
select public.admin_record_compat_test('12c00000-0000-4000-a000-000000000001',
  (select id from public.compatibility_targets where plan = 'Pro'), 'failed', 'Claude cambió la importación de archivos.');
reset role;
select pg_temp.check(not public.artifact_purchasable('12b00000-0000-4000-a000-000000000001'), 'un fallo detiene la venta');
do $$ begin
  insert into public.orders (buyer_id, artifact_id, amount_cents, status)
  values ('12a00000-0000-4000-a000-000000000003', '12b00000-0000-4000-a000-000000000001', 900, 'pending');
  raise exception 'FALLO: sin compatibilidad no se crea el pedido';
exception when invalid_parameter_value then null; end $$;

-- ---------- MOD-03: nadie revisa lo suyo ----------
update public.profiles set role = 'admin' where id = '12a00000-0000-4000-a000-000000000001';
insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256)
values ('12b00000-0000-4000-a000-000000000001', '1.1.0', 'x/2.zip', 10, repeat('b', 64));
select pg_temp.as_user('12a00000-0000-4000-a000-000000000001');
do $$ begin
  perform public.admin_review_version(
    (select id from public.artifact_versions where version = '1.1.0'
        and artifact_id = '12b00000-0000-4000-a000-000000000001'), true);
  raise exception 'FALLO: una admin no aprueba su propio producto';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_record_compat_test('12c00000-0000-4000-a000-000000000001',
    (select id from public.compatibility_targets where plan = 'Pro'), 'tested');
  raise exception 'FALLO: una admin no prueba su propio producto';
exception when insufficient_privilege then null; end $$;
reset role;

rollback;
