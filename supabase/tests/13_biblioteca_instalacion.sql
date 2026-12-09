-- V6 (LIB-01, LIB-03–LIB-06): versiones descargables, licencia, retiradas e instalación declarada.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('13a00000-0000-4000-a000-000000000001', 'lib.creadora@example.com', '{}'),
  ('13a00000-0000-4000-a000-000000000002', 'lib.compradora@example.com', '{}'),
  ('13a00000-0000-4000-a000-000000000003', 'lib.ajena@example.com', '{}'),
  ('13a00000-0000-4000-a000-000000000004', 'lib.admin@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now()
 where id = '13a00000-0000-4000-a000-000000000001';
update public.profiles set role = 'admin' where id = '13a00000-0000-4000-a000-000000000004';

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

insert into public.artifacts (id, creator_id, slug, title, status, price_cents)
values ('13b00000-0000-4000-a000-000000000001', '13a00000-0000-4000-a000-000000000001',
        'biblioteca-v6', 'Biblioteca V6', 'approved', 900);
insert into public.artifact_versions (id, artifact_id, version, file_path, file_size, sha256, review_status, is_current, prompt_md) values
  ('13c00000-0000-4000-a000-000000000001', '13b00000-0000-4000-a000-000000000001', '1.0.0', 'x/1.zip', 10, repeat('a', 64), 'superseded', false, 'Prompt 1'),
  ('13c00000-0000-4000-a000-000000000003', '13b00000-0000-4000-a000-000000000001', '1.0.1', 'x/0.zip', 10, repeat('c', 64), 'withdrawn', false, null),
  ('13c00000-0000-4000-a000-000000000002', '13b00000-0000-4000-a000-000000000001', '1.1.0', 'x/2.zip', 10, repeat('b', 64), 'approved', true, 'Prompt 2'),
  ('13c00000-0000-4000-a000-000000000004', '13b00000-0000-4000-a000-000000000001', '1.2.0', 'x/3.zip', 10, repeat('d', 64), 'quarantined', false, null);
-- La 1.0.0 se publicó hace un mes; la 1.0.1 se retiró por seguridad.
insert into public.artifact_version_events (artifact_id, version_id, version, to_status, is_current, created_at) values
  ('13b00000-0000-4000-a000-000000000001', '13c00000-0000-4000-a000-000000000001', '1.0.0', 'approved', true, now() - interval '30 days');
insert into public.artifact_version_events (artifact_id, version_id, version, from_status, to_status, is_current, reason) values
  ('13b00000-0000-4000-a000-000000000001', '13c00000-0000-4000-a000-000000000003', '1.0.1', 'approved', 'withdrawn', false,
   'Vulnerabilidad: enviaba datos a un dominio externo.');
insert into public.entitlements (buyer_id, artifact_id, granted_at)
values ('13a00000-0000-4000-a000-000000000002', '13b00000-0000-4000-a000-000000000001', now() - interval '10 days');
-- La compradora llegó a descargar la 1.0.1 antes de la retirada.
insert into public.downloads (user_id, artifact_version_id, created_at)
values ('13a00000-0000-4000-a000-000000000002', '13c00000-0000-4000-a000-000000000003', now() - interval '20 days');

-- ---------- Descargas: la licencia incluye todas las actualizaciones (por defecto) ----------
select pg_temp.as_user('13a00000-0000-4000-a000-000000000002');
select pg_temp.check((select version from public.request_download('13b00000-0000-4000-a000-000000000001')) = '1.1.0',
  'sin versión pedida, la actual');
select pg_temp.check((select sha256 from public.request_download('13b00000-0000-4000-a000-000000000001', '1.0.0')) = repeat('a', 64),
  'la anterior también, con su huella');
do $$ begin
  perform public.request_download('13b00000-0000-4000-a000-000000000001', '1.0.1');
  raise exception 'FALLO: una versión retirada no se descarga';
exception when no_data_found then null; end $$;
do $$ begin
  perform public.request_download('13b00000-0000-4000-a000-000000000001', '1.2.0');
  raise exception 'FALLO: una versión en cuarentena no se descarga';
exception when no_data_found then null; end $$;
select pg_temp.check((select withdrawn_version from public.my_library()) = '1.0.1', 'aviso de la versión retirada que descargó');
select pg_temp.check((select withdrawn_reason from public.my_library()) like 'Vulnerabilidad%', 'con su motivo');
select pg_temp.check((select count(*) from public.my_library_item('13b00000-0000-4000-a000-000000000001')) = 3,
  'lista 1.1.0, 1.0.0 y la retirada que descargó; no la de cuarentena');
reset role;

select pg_temp.as_user('13a00000-0000-4000-a000-000000000003');
do $$ begin
  perform public.request_download('13b00000-0000-4000-a000-000000000001', '1.0.0');
  raise exception 'FALLO: una persona ajena no descarga';
exception when insufficient_privilege then null; end $$;
select pg_temp.check((select count(*) from public.my_library_item('13b00000-0000-4000-a000-000000000001')) = 0,
  'una persona ajena no ve versiones');
reset role;

-- ---------- Ventana de actualizaciones (D04): solo 5 días tras la compra ----------
select pg_temp.as_user('13a00000-0000-4000-a000-000000000002');
do $$ begin
  perform public.admin_update_library_settings(5);
  raise exception 'FALLO: solo el admin cambia la ventana';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('13a00000-0000-4000-a000-000000000004');
select public.admin_update_library_settings(5);
reset role;

select pg_temp.as_user('13a00000-0000-4000-a000-000000000002');
select pg_temp.check((select version from public.request_download('13b00000-0000-4000-a000-000000000001')) = '1.0.0',
  'fuera de la ventana, la más reciente incluida');
do $$ begin
  perform public.request_download('13b00000-0000-4000-a000-000000000001', '1.1.0');
  raise exception 'FALLO: una versión fuera de la licencia no se descarga';
exception when sqlstate 'AR403' then null; end $$;
select pg_temp.check((select current_version from public.my_library()) = '1.0.0', 'la biblioteca ofrece la incluida');
select pg_temp.check((select newer_not_included from public.my_library()), 'y avisa de que hay una más nueva');
select pg_temp.check((select access from public.my_library_item('13b00000-0000-4000-a000-000000000001') where version = '1.1.0') = 'not_included',
  'la ficha marca la no incluida');
reset role;

select pg_temp.as_user('13a00000-0000-4000-a000-000000000001');
select pg_temp.check((select version from public.request_download('13b00000-0000-4000-a000-000000000001', '1.1.0')) = '1.1.0',
  'la creadora descarga cualquiera publicada');
reset role;

select pg_temp.as_user('13a00000-0000-4000-a000-000000000004');
select public.admin_update_library_settings(null);
reset role;

-- ---------- Instalación declarada ----------
select pg_temp.as_user('13a00000-0000-4000-a000-000000000002');
do $$ begin
  perform public.report_install('13c00000-0000-4000-a000-000000000004', 'installed');
  raise exception 'FALLO: no se declara una versión no descargada';
exception when insufficient_privilege then null; end $$;
select public.report_install('13c00000-0000-4000-a000-000000000002', 'installed');
select public.report_install('13c00000-0000-4000-a000-000000000002', 'needs_help');
select pg_temp.check((select count(*) from public.install_reports) = 1, 'repetir no duplica');
select pg_temp.check((select install_result from public.my_library_item('13b00000-0000-4000-a000-000000000001') where version = '1.1.0') = 'needs_help',
  'se puede cambiar el resultado');
do $$ begin
  insert into public.install_reports (user_id, version_id, artifact_id, result)
  values ('13a00000-0000-4000-a000-000000000002', '13c00000-0000-4000-a000-000000000001',
          '13b00000-0000-4000-a000-000000000001', 'installed');
  raise exception 'FALLO: no se escribe a mano';
exception when insufficient_privilege then null; end $$;
reset role;

select pg_temp.as_user('13a00000-0000-4000-a000-000000000003');
do $$ begin
  perform public.report_install('13c00000-0000-4000-a000-000000000002', 'installed');
  raise exception 'FALLO: una persona ajena no declara';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.install_stats('13b00000-0000-4000-a000-000000000001');
  raise exception 'FALLO: una persona ajena no ve estadísticas';
exception when insufficient_privilege then null; end $$;
select pg_temp.check((select count(*) from public.install_reports) = 0, 'no ve instalaciones ajenas');
reset role;

-- La descarga de la creadora no cuenta; la de la compradora sí.
select pg_temp.as_user('13a00000-0000-4000-a000-000000000001');
select pg_temp.check((select downloaders from public.install_stats('13b00000-0000-4000-a000-000000000001') where version = '1.1.0') = 1,
  'una compradora descargó la 1.1.0');
select pg_temp.check((select needs_help from public.install_stats('13b00000-0000-4000-a000-000000000001') where version = '1.1.0') = 1,
  'y pidió ayuda');
select pg_temp.check((select installed from public.install_stats('13b00000-0000-4000-a000-000000000001') where version = '1.0.0') = 0,
  'descargar no es instalar');
reset role;

rollback;
