-- V4 (MOD-04, PKG-04): estados de versión, transiciones, historial y retirada.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('11a00000-0000-4000-a000-000000000001', 'estados.creadora@example.com', '{}'),
  ('11a00000-0000-4000-a000-000000000002', 'estados.admin@example.com', '{}'),
  ('11a00000-0000-4000-a000-000000000003', 'estados.otra@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now()
 where id = '11a00000-0000-4000-a000-000000000001';
update public.profiles set role = 'admin' where id = '11a00000-0000-4000-a000-000000000002';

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
-- Id de una versión del artefacto de la prueba (las inserta la creadora, sin id fijo).
create function pg_temp.vid(ver text) returns uuid language sql security definer as $$
  select id from public.artifact_versions
   where artifact_id = '11b00000-0000-4000-a000-000000000001' and version = ver
$$;
create function pg_temp.status(v uuid) returns text language sql as $$
  select review_status::text || case when is_current then '+actual' else '' end
    from public.artifact_versions where id = v
$$;

-- Artefacto publicado con la versión 1.0.0 actual.
insert into public.artifacts (id, creator_id, slug, title, status)
values ('11b00000-0000-4000-a000-000000000001', '11a00000-0000-4000-a000-000000000001',
        'estados-de-version', 'Estados de versión', 'approved');
insert into public.artifact_versions (id, artifact_id, version, file_path, file_size, sha256, review_status, is_current)
values ('11c00000-0000-4000-a000-000000000001', '11b00000-0000-4000-a000-000000000001', '1.0.0',
        'x/1.zip', 10, repeat('1', 64), 'approved', true);

-- ---------- Versión nueva: revisión → publicada; la anterior, sustituida ----------
select pg_temp.as_user('11a00000-0000-4000-a000-000000000001');
insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256)
values ('11b00000-0000-4000-a000-000000000001', '1.1.0',
        'x/2.zip', 10, repeat('2', 64));
reset role;
select pg_temp.as_user('11a00000-0000-4000-a000-000000000002');
do $$ begin
  perform public.admin_move_version(pg_temp.vid('1.1.0'), 'approved', 'Directo sin revisión');
  raise exception 'FALLO: no se publica sin pasar por la revisión';
exception when invalid_parameter_value then null; end $$;
select public.admin_review_version(pg_temp.vid('1.1.0'), true);
reset role;
select pg_temp.check(pg_temp.status(pg_temp.vid('1.1.0')) = 'approved+actual', 'la 1.1.0 queda publicada');
select pg_temp.check(pg_temp.status('11c00000-0000-4000-a000-000000000001') = 'superseded', 'la 1.0.0 queda sustituida');

-- El público sigue viendo el historial (aprobadas y sustituidas).
select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
select pg_temp.check(
  (select count(*) from public.artifact_versions where artifact_id = '11b00000-0000-4000-a000-000000000001') = 2,
  'el público ve la versión publicada y la sustituida');
do $$ begin
  perform count(*) from public.artifact_version_events;
  raise exception 'FALLO: el público no ve el historial';
exception when insufficient_privilege then null; end $$;
reset role;

-- ---------- Transiciones prohibidas, también para el admin ----------
do $$ begin
  update public.artifact_versions set review_status = 'pending' where id = pg_temp.vid('1.1.0');
  raise exception 'FALLO: una versión publicada no vuelve a revisión';
exception when check_violation then null; end $$;
do $$ begin
  update public.artifact_versions set sha256 = repeat('9', 64) where id = pg_temp.vid('1.1.0');
  raise exception 'FALLO: el paquete de una versión revisada no cambia';
exception when check_violation then null; end $$;

-- ---------- Retirada: vuelve a la versión anterior (PKG-04) ----------
select pg_temp.as_user('11a00000-0000-4000-a000-000000000001');
do $$ begin
  perform public.admin_move_version(pg_temp.vid('1.1.0'), 'withdrawn', 'Fallo de seguridad grave');
  raise exception 'FALLO: una creadora no retira versiones';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('11a00000-0000-4000-a000-000000000002');
do $$ begin
  perform public.admin_move_version(pg_temp.vid('1.1.0'), 'withdrawn', 'corto');
  raise exception 'FALLO: retirar exige un motivo';
exception when invalid_parameter_value then null; end $$;
select public.admin_move_version(pg_temp.vid('1.1.0'), 'withdrawn',
                                 'Envía datos a un servidor externo sin avisar.');
reset role;
select pg_temp.check(pg_temp.status(pg_temp.vid('1.1.0')) = 'withdrawn', 'la 1.1.0 queda retirada');
select pg_temp.check(pg_temp.status('11c00000-0000-4000-a000-000000000001') = 'approved+actual', 'la 1.0.0 vuelve a ser la actual');
select pg_temp.check(
  (select status = 'approved' from public.artifacts where id = '11b00000-0000-4000-a000-000000000001'),
  'el artefacto sigue a la venta con la versión anterior');
select pg_temp.check(
  (select count(*) from public.audit_log where action = 'version.withdrawn'
      and entity_id = pg_temp.vid('1.1.0')::text) = 1,
  'la retirada queda en la auditoría');
do $$ begin
  update public.artifact_versions set review_status = 'approved' where id = pg_temp.vid('1.1.0');
  raise exception 'FALLO: una versión retirada no vuelve';
exception when check_violation then null; end $$;

-- ---------- Cuarentena (MOD-02) ----------
select pg_temp.as_user('11a00000-0000-4000-a000-000000000001');
insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256)
values ('11b00000-0000-4000-a000-000000000001', '1.2.0',
        'x/3.zip', 10, repeat('3', 64));
reset role;
select pg_temp.as_user('11a00000-0000-4000-a000-000000000002');
do $$ begin
  perform public.admin_move_version(pg_temp.vid('1.2.0'), 'pending', 'No estaba en cuarentena.');
  raise exception 'FALLO: solo se libera lo que está en cuarentena';
exception when invalid_parameter_value then null; end $$;
select public.admin_move_version(pg_temp.vid('1.2.0'), 'quarantined', 'Señal de minería en el script.');
reset role;
select pg_temp.as_user('11a00000-0000-4000-a000-000000000001');
-- La creadora no puede borrar ni sustituir lo que está en cuarentena.
delete from public.artifact_versions where id = pg_temp.vid('1.2.0');
reset role;
select pg_temp.check(pg_temp.status(pg_temp.vid('1.2.0')) = 'quarantined', 'la creadora no borra la cuarentena');
select pg_temp.as_user('11a00000-0000-4000-a000-000000000002');
do $$ begin
  perform public.admin_review_version(pg_temp.vid('1.2.0'), true);
  raise exception 'FALLO: no se aprueba algo en cuarentena';
exception when invalid_parameter_value then null; end $$;
select public.admin_move_version(pg_temp.vid('1.2.0'), 'pending', 'Falso positivo: es una animación.');
select public.admin_review_version(pg_temp.vid('1.2.0'), true);
reset role;
select pg_temp.check(pg_temp.status(pg_temp.vid('1.2.0')) = 'approved+actual', 'liberada y aprobada, pasa a ser la actual');
select pg_temp.check(pg_temp.status('11c00000-0000-4000-a000-000000000001') = 'superseded', 'la 1.0.0 vuelve a quedar sustituida');
select pg_temp.check(
  (select count(*) from public.artifact_versions where artifact_id = '11b00000-0000-4000-a000-000000000001' and is_current) = 1,
  'nunca hay dos versiones actuales');

-- ---------- Historial inmutable ----------
select pg_temp.as_user('11a00000-0000-4000-a000-000000000001');
select pg_temp.check(
  (select array_agg(to_status::text || case when is_current then '+actual' else '' end order by id)
     from public.artifact_version_events where version_id = pg_temp.vid('1.1.0'))
  = array['pending', 'approved', 'approved+actual', 'withdrawn'],
  'la creadora ve el historial de su versión');
select pg_temp.check(
  (select reason from public.artifact_version_events
    where version_id = pg_temp.vid('1.1.0') and to_status = 'withdrawn')
  = 'Envía datos a un servidor externo sin avisar.',
  'el historial guarda el motivo');
select pg_temp.check(
  (select actor_id from public.artifact_version_events
    where version_id = pg_temp.vid('1.1.0') and to_status = 'withdrawn')
  = '11a00000-0000-4000-a000-000000000002',
  'el historial guarda quién lo hizo');
do $$ begin
  update public.artifact_version_events set reason = 'otro';
  raise exception 'FALLO: el historial no se edita';
exception when insufficient_privilege then null; end $$;
do $$ begin
  delete from public.artifact_version_events;
  raise exception 'FALLO: el historial no se borra';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('11a00000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) from public.artifact_version_events) = 0, 'otra persona no ve el historial');
reset role;

-- ---------- Sin versiones seguras, el artefacto deja de venderse ----------
select pg_temp.as_user('11a00000-0000-4000-a000-000000000002');
select public.admin_move_version(pg_temp.vid('1.2.0'), 'withdrawn', 'Retirada legal por denuncia.');
select public.admin_move_version('11c00000-0000-4000-a000-000000000001', 'withdrawn', 'Retirada legal por denuncia.');
reset role;
select pg_temp.check(
  (select status = 'archived' from public.artifacts where id = '11b00000-0000-4000-a000-000000000001'),
  'sin versiones seguras, el artefacto se archiva');
select pg_temp.check(
  (select count(*) from public.artifact_versions where artifact_id = '11b00000-0000-4000-a000-000000000001' and is_current) = 0,
  'no queda ninguna versión actual');

rollback;
