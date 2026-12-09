-- Revisión de RLS de la Fase 8: tablas que no tenían pruebas propias o tenían
-- pocas (artifact_media, categories, reports, audit_log, platform_settings,
-- stripe_events). Se deshace al final.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('19000000-0000-4000-a000-000000000001', 'rev.comprador@example.com', '{}'),
  ('19000000-0000-4000-a000-000000000002', 'rev.admin@example.com', '{}');
update public.profiles set role = 'admin' where id = '19000000-0000-4000-a000-000000000002';

-- Un borrador de Lucía para comprobar que sus medios no se ven fuera.
insert into public.artifacts (id, creator_id, slug, title, status)
values ('29000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000001', 'rev-borrador', 'Borrador', 'draft');
insert into public.artifact_media (artifact_id, path) values
  ('29000000-0000-4000-a000-000000000001', 'borrador/portada.png'),
  ((select id from public.artifacts where slug = 'calculadora-de-precios'), 'publicado/portada.png');
-- La inserción como superusuario no cuenta como cambio del creador: sigue aprobado.
update public.artifacts set status = 'approved' where slug = 'calculadora-de-precios';

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;

create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  execute 'set local role anon';
end;
$$;

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then
    raise exception 'FALLO: %', msg;
  end if;
end;
$$;

-- ---------- Visitante anónimo ----------
select pg_temp.as_anon();
select pg_temp.check((select count(*) from public.artifact_media where path = 'publicado/portada.png') = 1,
  'anon ve los medios de un artefacto aprobado');
select pg_temp.check((select count(*) from public.artifact_media where path = 'borrador/portada.png') = 0,
  'anon no ve los medios de un borrador');
do $$ begin
  insert into public.artifact_media (artifact_id, path) values ('29000000-0000-4000-a000-000000000001', 'x.png');
  raise exception 'FALLO: anon no debe añadir medios';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.categories (slug, name_es, name_en) values ('anon', 'Anon', 'Anon');
  raise exception 'FALLO: anon no debe crear categorías';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform 1 from public.stripe_events;
  raise exception 'FALLO: anon no debe leer stripe_events';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform 1 from public.audit_log;
  raise exception 'FALLO: anon no debe leer la auditoría';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform 1 from public.reports;
  raise exception 'FALLO: anon no debe leer reportes';
exception when insufficient_privilege then null; end $$;
select pg_temp.check((select count(*) from public.platform_settings) >= 1, 'anon lee los ajustes públicos');
reset role;

-- ---------- Comprador ----------
select pg_temp.as_user('19000000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.artifact_media where path = 'borrador/portada.png') = 0,
  'un comprador no ve medios de borradores ajenos');
do $$ begin
  insert into public.artifact_media (artifact_id, path)
  values ((select id from public.artifacts where slug = 'calculadora-de-precios'), 'intruso.png');
  raise exception 'FALLO: un comprador no añade medios a artefactos ajenos';
exception when insufficient_privilege then null; end $$;
update public.artifact_media set alt = 'cambiado' where path = 'publicado/portada.png';
delete from public.artifact_media where path = 'publicado/portada.png';
do $$ begin
  update public.categories set name_es = 'Hackeada';
exception when insufficient_privilege then null; end $$;
do $$ begin
  update public.platform_settings set default_fee_bps = 0;
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform 1 from public.stripe_events;
  raise exception 'FALLO: un usuario no debe leer stripe_events';
exception when insufficient_privilege then null; end $$;
select pg_temp.check((select count(*) from public.audit_log) = 0, 'un comprador no ve la auditoría');
-- Reportar: solo con la función, en su nombre y sobre artefactos publicados.
select public.submit_report((select id from public.artifacts where slug = 'calculadora-de-precios'), 'broken',
  'La calculadora devuelve cero con cualquier precio.');
do $$ begin
  insert into public.reports (reporter_id, artifact_id, reason)
  values ('00000000-0000-4000-a000-000000000002', (select id from public.artifacts where slug = 'calculadora-de-precios'), 'other');
  raise exception 'FALLO: nadie reporta en nombre de otro';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.submit_report('29000000-0000-4000-a000-000000000001', 'other', 'Un borrador que no debería ver nadie.');
  raise exception 'FALLO: no se reportan artefactos que no se pueden ver';
exception when no_data_found then null; end $$;
do $$ begin
  update public.reports set status = 'resolved' where reporter_id = auth.uid();
  raise exception 'FALLO: un comprador no cambia reportes';
exception when insufficient_privilege then null; end $$;
select pg_temp.check((select count(*) from public.reports) = 1, 'el comprador solo ve su propio reporte');
reset role;

select pg_temp.check((select alt = '' from public.artifact_media where path = 'publicado/portada.png'),
  'un comprador no edita medios ajenos');
select pg_temp.check((select count(*) from public.artifact_media where path = 'publicado/portada.png') = 1,
  'un comprador no borra medios ajenos');
select pg_temp.check((select count(*) from public.categories where name_es = 'Hackeada') = 0,
  'un comprador no cambia categorías');
select pg_temp.check((select default_fee_bps <> 0 from public.platform_settings limit 1),
  'un comprador no cambia la comisión de la plataforma');
select pg_temp.check((select status = 'open' from public.reports where reporter_id = '19000000-0000-4000-a000-000000000001'),
  'un comprador no resuelve reportes');

-- ---------- Otra creadora ----------
select pg_temp.as_user('00000000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) from public.artifact_media where path = 'borrador/portada.png') = 0,
  'una creadora no ve los medios de borradores de otra');
delete from public.artifact_media where artifact_id = '29000000-0000-4000-a000-000000000001';
reset role;
select pg_temp.check((select count(*) from public.artifact_media where path = 'borrador/portada.png') = 1,
  'una creadora no borra medios de otra');

-- ---------- Dueña del artefacto ----------
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.artifact_media where path = 'borrador/portada.png') = 1,
  'la creadora ve los medios de su borrador');
insert into public.artifact_media (artifact_id, path) values ('29000000-0000-4000-a000-000000000001', 'borrador/captura.png');
select pg_temp.check((select count(*) from public.reports) = 0, 'la creadora no ve reportes ajenos');
reset role;
select pg_temp.check((select count(*) from public.artifact_media where artifact_id = '29000000-0000-4000-a000-000000000001') = 2,
  'la creadora añade medios a su artefacto');

-- ---------- Admin ----------
select pg_temp.as_user('19000000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) from public.reports) >= 1, 'el admin ve todos los reportes');
select public.admin_decide_report((select id from public.reports where reporter_id = '19000000-0000-4000-a000-000000000001'),
  'resolved', 'Comprobado y corregido por el creador.', false);
do $$ begin
  perform 1 from public.stripe_events;
  raise exception 'FALLO: ni el admin lee stripe_events desde el cliente';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.check((select status = 'resolved' from public.reports where reporter_id = '19000000-0000-4000-a000-000000000001'),
  'el admin resuelve reportes');

rollback;
