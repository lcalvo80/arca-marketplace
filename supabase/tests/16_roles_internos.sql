-- V9 (PRO-05, IAM-04): roles internos, verificación en dos pasos y nadie
-- revisa su propio producto.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('16a00000-0000-4000-a000-000000000001', 'rol.admin@example.com', '{}'),
  ('16a00000-0000-4000-a000-000000000002', 'rol.moderadora@example.com', '{}'),
  ('16a00000-0000-4000-a000-000000000003', 'rol.soporte@example.com', '{}'),
  ('16a00000-0000-4000-a000-000000000004', 'rol.finanzas@example.com', '{}'),
  ('16a00000-0000-4000-a000-000000000005', 'rol.creadora@example.com', '{}');
update public.profiles set role = 'admin' where id = '16a00000-0000-4000-a000-000000000001';
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now()
 where id in ('16a00000-0000-4000-a000-000000000002', '16a00000-0000-4000-a000-000000000005',
              '16a00000-0000-4000-a000-000000000001');
update public.profiles set role = 'admin' where id = '16a00000-0000-4000-a000-000000000001';

create function pg_temp.as_user(uid uuid, aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'aal', aal)::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;

-- Dos productos pendientes: uno de la creadora y otro de la moderadora; uno del admin.
insert into public.artifacts (id, creator_id, slug, title, status) values
  ('16b00000-0000-4000-a000-000000000001', '16a00000-0000-4000-a000-000000000005', 'rol-ajeno', 'Ajeno', 'pending_review'),
  ('16b00000-0000-4000-a000-000000000002', '16a00000-0000-4000-a000-000000000002', 'rol-propio', 'Propio', 'pending_review'),
  ('16b00000-0000-4000-a000-000000000003', '16a00000-0000-4000-a000-000000000001', 'rol-admin', 'Del admin', 'pending_review');
insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256) values
  ('16b00000-0000-4000-a000-000000000001', '1.0.0', 'r/1.zip', 10, repeat('1', 64)),
  ('16b00000-0000-4000-a000-000000000002', '1.0.0', 'r/2.zip', 10, repeat('2', 64)),
  ('16b00000-0000-4000-a000-000000000003', '1.0.0', 'r/3.zip', 10, repeat('3', 64));

-- ---------- Alta interna: solo el admin y nunca a sí mismo ----------
select pg_temp.as_user('16a00000-0000-4000-a000-000000000002');
do $$ begin
  perform public.admin_grant_staff('rol.moderadora@example.com', 'moderator');
  raise exception 'FALLO: nadie se concede un rol';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_review_artifact('16b00000-0000-4000-a000-000000000001', true);
  raise exception 'FALLO: sin rol no se modera';
exception when insufficient_privilege then null; end $$;
select pg_temp.check(not exists (select 1 from public.artifacts where id = '16b00000-0000-4000-a000-000000000001'),
  'sin rol no ve lo pendiente ajeno');
reset role;

select pg_temp.as_user('16a00000-0000-4000-a000-000000000001');
do $$ begin
  perform public.admin_grant_staff('rol.admin@example.com', 'finance');
  raise exception 'FALLO: el admin no se cambia sus roles';
exception when insufficient_privilege then null; end $$;
select public.admin_grant_staff('rol.moderadora@example.com', 'moderator');
select public.admin_grant_staff('rol.soporte@example.com', 'support');
select public.admin_grant_staff('rol.finanzas@example.com', 'finance', now() + interval '30 days');
select pg_temp.check((select count(*) from public.admin_list_staff()) = 3, 'lista de personal');
reset role;
select pg_temp.check((select count(*) from public.audit_log where action = 'staff.grant') = 3, 'altas auditadas');

-- ---------- Moderación ----------
select pg_temp.as_user('16a00000-0000-4000-a000-000000000002');
select pg_temp.check((select roles = '{moderator}' and not is_admin from public.my_staff_access()), 've su acceso');
select pg_temp.check(exists (select 1 from public.artifacts where id = '16b00000-0000-4000-a000-000000000001'),
  'moderación ve lo pendiente');
select public.admin_review_artifact('16b00000-0000-4000-a000-000000000001', true);
do $$ begin
  perform public.admin_review_artifact('16b00000-0000-4000-a000-000000000002', true);
  raise exception 'FALLO: no aprueba su propio producto';
exception when insufficient_privilege then null; end $$;
do $$ begin
  update public.artifacts set status = 'approved' where id = '16b00000-0000-4000-a000-000000000002';
  if (select status from public.artifacts where id = '16b00000-0000-4000-a000-000000000002') = 'approved' then
    raise exception 'FALLO: tampoco se lo aprueba editando la tabla';
  end if;
exception when insufficient_privilege or check_violation or raise_exception then
  if sqlerrm like 'FALLO%' then raise; end if;
end $$;
do $$ begin
  perform public.admin_list_orders('');
  raise exception 'FALLO: moderación no ve pedidos';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_tickets();
  raise exception 'FALLO: moderación no ve la bandeja de soporte';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_update_settings(1500, 0, 50, 90);
  raise exception 'FALLO: moderación no toca los ajustes';
exception when insufficient_privilege or undefined_function then null; end $$;
reset role;
select pg_temp.check((select status from public.artifacts where id = '16b00000-0000-4000-a000-000000000001') = 'approved',
  'aprobado por moderación');
select pg_temp.check((select status from public.artifacts where id = '16b00000-0000-4000-a000-000000000002') = 'pending_review',
  'el propio sigue pendiente');

-- El admin tampoco revisa lo suyo; sí lo de la moderadora.
select pg_temp.as_user('16a00000-0000-4000-a000-000000000001');
do $$ begin
  perform public.admin_review_artifact('16b00000-0000-4000-a000-000000000003', true);
  raise exception 'FALLO: el admin no aprueba su propio producto';
exception when insufficient_privilege then null; end $$;
select public.admin_review_artifact('16b00000-0000-4000-a000-000000000002', true);
reset role;

-- ---------- Soporte y finanzas: cada uno lo suyo ----------
select pg_temp.as_user('16a00000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) from public.admin_tickets()) >= 0, 'soporte ve la bandeja');
do $$ begin
  perform public.admin_list_orders('');
  raise exception 'FALLO: soporte no ve pedidos';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_review_artifact('16b00000-0000-4000-a000-000000000003', false, 'Motivo suficientemente largo');
  raise exception 'FALLO: soporte no modera';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('16a00000-0000-4000-a000-000000000004');
select pg_temp.check((select count(*) from public.admin_list_orders('')) >= 0, 'finanzas ve pedidos');
do $$ begin
  perform public.admin_tickets();
  raise exception 'FALLO: finanzas no ve la bandeja';
exception when insufficient_privilege then null; end $$;
reset role;

-- Un rol caducado deja de valer.
update public.staff_roles set expires_at = now() - interval '1 minute'
 where user_id = '16a00000-0000-4000-a000-000000000004';
select pg_temp.as_user('16a00000-0000-4000-a000-000000000004');
do $$ begin
  perform public.admin_list_orders('');
  raise exception 'FALLO: un rol caducado no sirve';
exception when insufficient_privilege then null; end $$;
reset role;

-- ---------- Verificación en dos pasos (IAM-04) ----------
select pg_temp.as_user('16a00000-0000-4000-a000-000000000001', 'aal1');
do $$ begin
  perform public.admin_set_staff_mfa(true);
  raise exception 'FALLO: solo se exige desde una sesión verificada';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('16a00000-0000-4000-a000-000000000001', 'aal2');
select public.admin_set_staff_mfa(true);
select pg_temp.check(public.is_admin(), 'el admin verificado entra');
reset role;
select pg_temp.as_user('16a00000-0000-4000-a000-000000000001', 'aal1');
select pg_temp.check(not public.is_admin(), 'el admin sin verificar no entra');
select pg_temp.check((select is_admin and not mfa_ok from public.my_staff_access()), 'sabe que le falta verificar');
reset role;
select pg_temp.as_user('16a00000-0000-4000-a000-000000000003', 'aal1');
do $$ begin
  perform public.admin_tickets();
  raise exception 'FALLO: soporte sin verificar no entra';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('16a00000-0000-4000-a000-000000000003', 'aal2');
select pg_temp.check((select count(*) from public.admin_tickets()) >= 0, 'soporte verificado entra');
reset role;

-- Revocar (desde una sesión verificada).
select pg_temp.as_user('16a00000-0000-4000-a000-000000000001', 'aal2');
select public.admin_revoke_staff('16a00000-0000-4000-a000-000000000003', 'support');
reset role;
select pg_temp.as_user('16a00000-0000-4000-a000-000000000003', 'aal2');
do $$ begin
  perform public.admin_tickets();
  raise exception 'FALLO: sin el rol ya no entra';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.check(exists (select 1 from public.audit_log where action = 'staff.revoke'), 'baja auditada');
select pg_temp.check(exists (select 1 from public.audit_log where action = 'settings.staff_mfa'), 'cambio de MFA auditado');

rollback;
