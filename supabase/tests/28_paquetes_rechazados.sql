-- C38 · E02: un paquete rechazado queda registrado con su huella y sus avisos.
-- Solo lo escribe el creador del artefacto; lo leen él y moderación (salvo en
-- su propio producto). Nadie lo cambia ni lo borra desde la web. Se deshace al final.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('28a00000-0000-4000-a000-000000000001', 'rech.admin@example.com', '{}'),
  ('28a00000-0000-4000-a000-000000000002', 'rech.creadora@example.com', '{}'),
  ('28a00000-0000-4000-a000-000000000003', 'rech.curiosa@example.com', '{}'),
  ('28a00000-0000-4000-a000-000000000004', 'rech.moderadora@example.com', '{}');
update public.profiles set role = 'admin' where id = '28a00000-0000-4000-a000-000000000001';
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now()
 where id in ('28a00000-0000-4000-a000-000000000002', '28a00000-0000-4000-a000-000000000004');
insert into public.staff_roles (user_id, role, granted_by)
values ('28a00000-0000-4000-a000-000000000004', 'moderator', '28a00000-0000-4000-a000-000000000001');

insert into public.artifacts (id, creator_id, slug, title) values
  ('28a00000-0000-4000-a000-0000000000a1', '28a00000-0000-4000-a000-000000000002', 'rech-borrador', 'Borrador'),
  ('28a00000-0000-4000-a000-0000000000a2', '28a00000-0000-4000-a000-000000000004', 'rech-de-la-moderadora', 'Suyo');

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;

create function pg_temp.fails(stmt text, msg text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    return;
  end;
  raise exception 'FALLO: %', msg;
end;
$$;

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
end;
$$;

-- La creadora registra dos rechazos de su borrador.
select pg_temp.as_user('28a00000-0000-4000-a000-000000000002');
select public.record_package_rejection('28a00000-0000-4000-a000-0000000000a1', 'sin-tests.zip', 2048,
  repeat('AB', 32), 'montaje',
  '[{"code": "pkg-missing-file", "severity": "block", "message": "Falta TESTS.md en la raíz del paquete."}]');
select public.record_package_rejection('28a00000-0000-4000-a000-0000000000a1', 'ruta-fuera.zip', 1024,
  repeat('c', 64), 'validacion',
  (select jsonb_agg(jsonb_build_object('code', 'zip-slip', 'severity', 'block', 'message', 'x'))
     from generate_series(1, 80)));
select pg_temp.check((select count(*) = 2 from public.package_rejections_for('28a00000-0000-4000-a000-0000000000a1')),
  'la creadora ve sus dos rechazos');
select pg_temp.check((select sha256 = repeat('ab', 32) and stage = 'montaje' and file_size = 2048
                        and findings -> 0 ->> 'code' = 'pkg-missing-file'
                        from public.package_rejections_for('28a00000-0000-4000-a000-0000000000a1')
                       where file_name = 'sin-tests.zip'),
  'se guardan la huella (en minúsculas), el paso, el tamaño y los avisos');
select pg_temp.check((select jsonb_array_length(findings) = 50
                        from public.package_rejections_for('28a00000-0000-4000-a000-0000000000a1')
                       where file_name = 'ruta-fuera.zip'),
  'como mucho se guardan 50 avisos');
select pg_temp.fails($$select * from public.package_rejections$$, 'la tabla no se lee directamente');
select pg_temp.fails($$update public.package_rejections set stage = 'formato'$$, 'el registro no se cambia');
select pg_temp.fails($$delete from public.package_rejections$$, 'el registro no se borra');
select pg_temp.fails($$select public.record_package_rejection('28a00000-0000-4000-a000-0000000000a2',
  'ajeno.zip', 1, repeat('a', 64), 'formato', '[]')$$, 'no registra rechazos de un artefacto ajeno');
select pg_temp.fails($$select public.record_package_rejection('28a00000-0000-4000-a000-0000000000a1',
  'x.zip', 1, 'no-es-una-huella', 'formato', '[]')$$, 'la huella tiene que ser SHA-256');
select pg_temp.fails($$select public.record_package_rejection('28a00000-0000-4000-a000-0000000000a1',
  'x.zip', 1, repeat('a', 64), 'otro', '[]')$$, 'solo los pasos previstos');
reset role;

-- Otra persona con sesión no ve ni registra nada.
select pg_temp.as_user('28a00000-0000-4000-a000-000000000003');
select pg_temp.fails($$select * from public.package_rejections_for('28a00000-0000-4000-a000-0000000000a1')$$,
  'una persona cualquiera no ve los rechazos');
select pg_temp.fails($$select public.record_package_rejection('28a00000-0000-4000-a000-0000000000a1',
  'x.zip', 1, repeat('a', 64), 'formato', '[]')$$, 'una persona cualquiera no registra rechazos');
reset role;

-- Un visitante sin cuenta no puede llamar a las funciones.
set local role anon;
select pg_temp.fails($$select * from public.package_rejections_for('28a00000-0000-4000-a000-0000000000a1')$$,
  'un visitante no ve los rechazos');
select pg_temp.fails($$select public.record_package_rejection('28a00000-0000-4000-a000-0000000000a1',
  'x.zip', 1, repeat('a', 64), 'formato', '[]')$$, 'un visitante no registra rechazos');
reset role;

-- Moderación los ve, salvo en su propio producto.
select pg_temp.as_user('28a00000-0000-4000-a000-000000000004');
select pg_temp.check((select count(*) = 2 from public.package_rejections_for('28a00000-0000-4000-a000-0000000000a1')),
  'moderación ve los rechazos del producto que revisa');
reset role;
select pg_temp.as_user('28a00000-0000-4000-a000-000000000004');
select public.record_package_rejection('28a00000-0000-4000-a000-0000000000a2', 'propio.zip', 1,
  repeat('d', 64), 'formato', '[]');
reset role;
select pg_temp.as_user('28a00000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) = 1 from public.package_rejections_for('28a00000-0000-4000-a000-0000000000a2')),
  'el admin ve los rechazos de cualquier producto');
reset role;

-- Si el borrador se borra, el registro queda (sin artefacto).
delete from public.artifacts where id = '28a00000-0000-4000-a000-0000000000a1';
select pg_temp.check((select count(*) = 2 from public.package_rejections
                       where creator_id = '28a00000-0000-4000-a000-000000000002' and artifact_id is null),
  'borrar el borrador no borra el registro de rechazos');

-- Freno de 100 rechazos por hora y creador.
select pg_temp.as_user('28a00000-0000-4000-a000-000000000004');
do $$
begin
  for i in 1..99 loop
    perform public.record_package_rejection('28a00000-0000-4000-a000-0000000000a2', 'bucle.zip', 1,
      repeat('e', 64), 'formato', '[]');
  end loop;
end $$;
select pg_temp.fails($$select public.record_package_rejection('28a00000-0000-4000-a000-0000000000a2',
  'bucle.zip', 1, repeat('e', 64), 'formato', '[]')$$, 'no más de 100 rechazos por hora');
reset role;

rollback;
