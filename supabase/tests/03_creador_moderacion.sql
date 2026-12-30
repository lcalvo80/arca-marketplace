-- Fase 4: acuerdo de creador, versiones revisadas, bloqueo y acciones del admin.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('30000000-0000-4000-a000-000000000001', 'nueva@example.com', '{}'),
  ('30000000-0000-4000-a000-000000000002', 'jefa@example.com', '{}');
update public.profiles set role = 'admin' where id = '30000000-0000-4000-a000-000000000002';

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

-- ---------- Acuerdo de creador ----------
select pg_temp.as_user('30000000-0000-4000-a000-000000000001');
select pg_temp.check(not public.can_publish(), 'un comprador no publica');
select pg_temp.check(
  (select role = 'creator' and creator_agreement_at is not null from public.accept_creator_agreement()),
  'aceptar el acuerdo convierte en creadora');
select pg_temp.check(public.can_publish(), 'con el acuerdo ya puede publicar');
insert into public.artifacts (creator_id, slug, title)
values (auth.uid(), 'mi-primer-artefacto', 'Mi primer artefacto');
reset role;
-- Id fijo para el resto de la prueba.
update public.artifacts set id = '40000000-0000-4000-a000-000000000001' where slug = 'mi-primer-artefacto';
select pg_temp.as_user('30000000-0000-4000-a000-000000000001');
do $$ begin
  insert into public.artifacts (creator_id, slug, title, status) values (auth.uid(), 'directo', 'Directo', 'pending_review');
  raise exception 'FALLO: un artefacto nuevo empieza como borrador';
exception when insufficient_privilege then null; end $$;

-- ---------- Versiones ----------
-- La crea el servidor tras el análisis (MOD-01) y entra pendiente, sin ser la actual.
reset role;
insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256)
values ('40000000-0000-4000-a000-000000000001', '1.0.0',
        '30000000-0000-4000-a000-000000000001/40000000-0000-4000-a000-000000000001/a.html', 100, repeat('b', 64));
update public.artifact_versions set id = '50000000-0000-4000-a000-000000000001' where version = '1.0.0'
   and artifact_id = '40000000-0000-4000-a000-000000000001';
select pg_temp.as_user('30000000-0000-4000-a000-000000000001');
select pg_temp.check(
  (select review_status = 'pending' and not is_current from public.artifact_versions where id = '50000000-0000-4000-a000-000000000001'),
  'la versión nueva entra pendiente');
do $$ begin
  update public.artifact_versions set is_current = true where id = '50000000-0000-4000-a000-000000000001';
  raise exception 'FALLO: el creador no elige la versión actual';
exception when insufficient_privilege then null; end $$;
update public.artifact_versions set instructions_md = 'Ábrelo en el navegador.' where id = '50000000-0000-4000-a000-000000000001';
update public.artifacts set status = 'pending_review' where id = '40000000-0000-4000-a000-000000000001';
do $$ begin
  perform public.admin_review_artifact('40000000-0000-4000-a000-000000000001', true);
  raise exception 'FALLO: una creadora no se aprueba a sí misma';
exception when insufficient_privilege then null; end $$;
reset role;

-- ---------- Revisión del admin ----------
select pg_temp.as_user('30000000-0000-4000-a000-000000000002');
do $$ begin
  perform public.admin_review_artifact('40000000-0000-4000-a000-000000000001', false, 'corto');
  raise exception 'FALLO: rechazar exige un motivo';
exception when invalid_parameter_value then null; end $$;
select pg_temp.check(
  (select status = 'rejected' from public.admin_review_artifact('40000000-0000-4000-a000-000000000001', false,
     'La descripción es demasiado breve.')),
  'el admin rechaza con motivo');
select pg_temp.check(
  (select review_status = 'pending' from public.artifact_versions where id = '50000000-0000-4000-a000-000000000001'),
  'rechazar el artefacto no rechaza su paquete');
reset role;
select pg_temp.as_user('30000000-0000-4000-a000-000000000001');
update public.artifacts set description_md = 'Una descripción más completa del artefacto.', status = 'pending_review'
 where id = '40000000-0000-4000-a000-000000000001';
reset role;
select pg_temp.as_user('30000000-0000-4000-a000-000000000002');
select pg_temp.check(
  (select status = 'approved' and published_at is not null
     from public.admin_review_artifact('40000000-0000-4000-a000-000000000001', true)),
  'el admin aprueba');
select pg_temp.check(
  (select review_status = 'approved' and is_current from public.artifact_versions where id = '50000000-0000-4000-a000-000000000001'),
  'al aprobar, su versión pasa a ser la actual');
select pg_temp.check(
  (select count(*) from public.audit_log where entity_id = '40000000-0000-4000-a000-000000000001' and action = 'artifact.approve') = 1,
  'la aprobación queda en la auditoría');
select public.admin_set_featured('40000000-0000-4000-a000-000000000001', true);
reset role;

-- ---------- Versión nueva de un artefacto publicado ----------
-- V2.0 (PKG-02/03, MOD-01): la crea el servidor; guarda el manifiesto v1 y admite ZIP de hasta 25 MB.
insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256, changelog_md, manifest_json)
values ('40000000-0000-4000-a000-000000000001', '1.1.0',
        '30000000-0000-4000-a000-000000000001/40000000-0000-4000-a000-000000000001/b.zip', 26214400, repeat('c', 64), 'Mejoras',
        '{"schemaVersion": 1, "entrypoint": "artifact.html"}');
update public.artifact_versions set id = '50000000-0000-4000-a000-000000000002' where version = '1.1.0'
   and artifact_id = '40000000-0000-4000-a000-000000000001';
select pg_temp.as_user('30000000-0000-4000-a000-000000000001');
select pg_temp.check(
  (select status = 'approved' from public.artifacts where id = '40000000-0000-4000-a000-000000000001'),
  'una versión nueva no oculta el artefacto');
reset role;
do $$ begin
  insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256)
  values ('40000000-0000-4000-a000-000000000001', '2.0.0', 'x/y/z.zip', 26214401, repeat('d', 64));
  raise exception 'FALLO: un paquete de más de 25 MB no se acepta';
exception when check_violation then null; end $$;
do $$ begin
  insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256, manifest_json)
  values ('40000000-0000-4000-a000-000000000001', '2.0.0', 'x/y/z.zip', 1, repeat('d', 64), '[1]');
  raise exception 'FALLO: el manifiesto tiene que ser un objeto JSON';
exception when check_violation then null; end $$;
do $$ begin
  insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256)
  values ('40000000-0000-4000-a000-000000000001', '1.0.5', 'x/y/z.html', 1, repeat('d', 64));
  raise exception 'FALLO: una versión nueva debe ser mayor que las anteriores';
exception when check_violation then null; end $$;
select pg_temp.as_user('30000000-0000-4000-a000-000000000001');
-- Cambiar el precio no requiere revisión; cambiar el contenido, sí.
update public.artifacts set price_cents = 900 where id = '40000000-0000-4000-a000-000000000001';
select pg_temp.check(
  (select status = 'approved' from public.artifacts where id = '40000000-0000-4000-a000-000000000001'),
  'cambiar el precio no lo devuelve a revisión');
do $$ begin
  update public.artifacts set featured = false where id = '40000000-0000-4000-a000-000000000001';
  raise exception 'FALLO: el creador no cambia «destacado»';
exception when insufficient_privilege then null; end $$;
reset role;

-- Un visitante no ve la versión pendiente.
select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
select pg_temp.check(
  (select count(*) from public.artifact_versions where artifact_id = '40000000-0000-4000-a000-000000000001') = 1,
  'el público solo ve versiones aprobadas');
reset role;

select pg_temp.as_user('30000000-0000-4000-a000-000000000002');
select pg_temp.check(
  (select is_current from public.admin_review_version('50000000-0000-4000-a000-000000000002', true)),
  'aprobar la versión nueva la hace actual');
select pg_temp.check(
  (select not is_current from public.artifact_versions where id = '50000000-0000-4000-a000-000000000001'),
  'la versión anterior deja de ser la actual');
reset role;

select pg_temp.as_user('30000000-0000-4000-a000-000000000001');
update public.artifacts set title = 'Mi primer artefacto mejorado' where id = '40000000-0000-4000-a000-000000000001';
select pg_temp.check(
  (select status = 'pending_review' from public.artifacts where id = '40000000-0000-4000-a000-000000000001'),
  'cambiar el contenido de un artefacto publicado lo devuelve a revisión');
do $$ begin
  update public.artifact_versions set changelog_md = 'x' where id = '50000000-0000-4000-a000-000000000002';
  if found then raise exception 'FALLO: una versión aprobada no se edita'; end if;
end $$;
reset role;

-- ---------- Bloqueo y comisión ----------
select pg_temp.as_user('30000000-0000-4000-a000-000000000002');
select public.admin_update_user('30000000-0000-4000-a000-000000000001', 500, false);
select public.admin_set_suspension('30000000-0000-4000-a000-000000000001', true, 'Prueba de bloqueo de una cuenta.');
do $$ begin
  perform public.admin_set_suspension('30000000-0000-4000-a000-000000000002', true, 'Intento de bloquear al admin.');
  raise exception 'FALLO: un admin no se bloquea';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.admin_update_settings(20000, 0);
  raise exception 'FALLO: comisión fuera de rango';
exception when invalid_parameter_value then null; end $$;
select public.admin_update_settings(1200, 0);
select pg_temp.check((select default_fee_bps = 1200 from public.platform_settings), 'el admin cambia la comisión');
select pg_temp.check((select count(*) >= 3 from public.admin_list_users('nueva')) is not null, 'el admin lista usuarios');
select pg_temp.check(
  (select custom_fee_bps = 500 and blocked_at is not null from public.admin_list_users('nueva')),
  'el admin ve la comisión y el bloqueo');
reset role;

select pg_temp.as_user('30000000-0000-4000-a000-000000000001');
select pg_temp.check(not public.can_publish(), 'una cuenta bloqueada no publica');
do $$ begin
  insert into public.artifacts (creator_id, slug, title) values (auth.uid(), 'bloqueada', 'Bloqueada');
  raise exception 'FALLO: una cuenta bloqueada no crea artefactos';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_list_users();
  raise exception 'FALLO: solo el admin lista usuarios';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.audit('x', 'y', 'z');
  raise exception 'FALLO: la auditoría no se escribe desde el cliente';
exception when insufficient_privilege then null; end $$;
reset role;

rollback;
