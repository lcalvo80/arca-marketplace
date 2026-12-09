-- V7 (IAM-02, IAM-06): cuenta, exportación, suspensión y cierre.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('14a00000-0000-4000-a000-000000000001', 'cuenta.creadora@example.com', '{}'),
  ('14a00000-0000-4000-a000-000000000002', 'cuenta.compradora@example.com', '{}'),
  ('14a00000-0000-4000-a000-000000000003', 'cuenta.admin@example.com', '{}'),
  ('14a00000-0000-4000-a000-000000000004', 'cuenta.otra@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now(),
       stripe_account_id = 'acct_cuenta', charges_enabled = true, display_name = 'Creadora Cuenta'
 where id = '14a00000-0000-4000-a000-000000000001';
update public.profiles set role = 'admin' where id = '14a00000-0000-4000-a000-000000000003';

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

insert into public.artifacts (id, creator_id, slug, title, status, price_cents) values
  ('14b00000-0000-4000-a000-000000000001', '14a00000-0000-4000-a000-000000000001', 'cuenta-pago', 'Cuenta de pago', 'approved', 900),
  ('14b00000-0000-4000-a000-000000000002', '14a00000-0000-4000-a000-000000000001', 'cuenta-gratis', 'Cuenta gratis', 'approved', 0);
insert into public.orders (buyer_id, artifact_id, amount_cents, platform_fee_cents, status)
values ('14a00000-0000-4000-a000-000000000002', '14b00000-0000-4000-a000-000000000001', 900, 135, 'paid');
insert into public.orders (buyer_id, artifact_id, amount_cents, platform_fee_cents, status)
values ('14a00000-0000-4000-a000-000000000004', '14b00000-0000-4000-a000-000000000001', 900, 135, 'paid');
insert into public.entitlements (buyer_id, artifact_id)
values ('14a00000-0000-4000-a000-000000000002', '14b00000-0000-4000-a000-000000000001');

-- ---------- Mi cuenta y preferencias ----------
select pg_temp.as_user('14a00000-0000-4000-a000-000000000002');
select pg_temp.check((select email from public.my_account()) = 'cuenta.compradora@example.com', 've su correo');
update public.profiles set locale = 'en' where id = auth.uid();
select pg_temp.check((select locale from public.my_account()) = 'en', 'cambia el idioma');
do $$ begin
  update public.profiles set locale = 'fr' where id = auth.uid();
  raise exception 'FALLO: solo es o en';
exception when check_violation then null; end $$;
do $$ begin
  update public.profiles set role = 'admin' where id = auth.uid();
  raise exception 'FALLO: el rol no se edita desde el perfil';
exception when insufficient_privilege then null; end $$;
insert into public.email_prefs (user_id, marketing) values (auth.uid(), true);
select pg_temp.check((select marketing_consent_at is not null from public.email_prefs), 'el consentimiento lleva fecha');
update public.email_prefs set marketing = false where user_id = auth.uid();
select pg_temp.check((select marketing_consent_at is null from public.email_prefs), 'retirarlo borra la fecha');
do $$ begin
  update public.email_prefs set marketing_consent_at = now() where user_id = auth.uid();
  raise exception 'FALLO: la fecha no se escribe a mano';
exception when insufficient_privilege then null; end $$;

insert into public.version_alerts (user_id, artifact_id) values (auth.uid(), '14b00000-0000-4000-a000-000000000001');
reset role;
select pg_temp.check((select count(*) from public.version_alert_recipients('14b00000-0000-4000-a000-000000000001')) = 1,
  'recibe el aviso de versión');
update public.email_prefs set product_updates = false where user_id = '14a00000-0000-4000-a000-000000000002';
select pg_temp.check((select count(*) from public.version_alert_recipients('14b00000-0000-4000-a000-000000000001')) = 0,
  'sin novedades, no se le avisa');
select pg_temp.as_user('14a00000-0000-4000-a000-000000000002');

-- ---------- Exportación: solo lo propio ----------
select pg_temp.check(jsonb_array_length(public.my_data_export() -> 'orders') = 1, 'exporta su pedido, no el ajeno');
select pg_temp.check(public.my_data_export() -> 'account' ->> 'email' = 'cuenta.compradora@example.com', 'con su correo');
select pg_temp.check(jsonb_array_length(public.my_data_export() -> 'library') = 1, 'y su biblioteca');
reset role;

select pg_temp.as_user('14a00000-0000-4000-a000-000000000001');
select pg_temp.check(jsonb_array_length(public.my_data_export() -> 'sales') = 2, 'la creadora exporta sus ventas');
select pg_temp.check(public.my_data_export()::text not like '%cuenta.compradora%', 'sin datos de quien compró');
select pg_temp.check(public.my_data_export()::text not like '%14a00000-0000-4000-a000-000000000002%', 'ni su identificador');
reset role;

select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
do $$ begin
  perform public.my_data_export();
  raise exception 'FALLO: sin sesión no se exporta';
exception when insufficient_privilege then null; end $$;
reset role;

-- ---------- Suspensión (IAM-06) ----------
select pg_temp.check(public.artifact_purchasable('14b00000-0000-4000-a000-000000000001'), 'antes se vende');
select pg_temp.as_user('14a00000-0000-4000-a000-000000000003');
do $$ begin
  perform public.admin_set_suspension('14a00000-0000-4000-a000-000000000001', true, 'fraude');
  raise exception 'FALLO: hace falta un motivo';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.admin_update_user('14a00000-0000-4000-a000-000000000001', null, true);
  raise exception 'FALLO: no se suspende sin motivo por la vía antigua';
exception when invalid_parameter_value then null; end $$;
select public.admin_set_suspension('14a00000-0000-4000-a000-000000000001', true,
  'Investigación por posible fraude en reseñas.');
select pg_temp.check((select suspension_reason from public.admin_list_users('cuenta')
                       where id = '14a00000-0000-4000-a000-000000000001') like 'Investigación%', 'el admin ve el motivo');
reset role;

select pg_temp.check(not public.artifact_purchasable('14b00000-0000-4000-a000-000000000001'), 'suspendida no vende');
do $$ begin
  insert into public.orders (buyer_id, artifact_id, amount_cents, platform_fee_cents)
  values ('14a00000-0000-4000-a000-000000000004', '14b00000-0000-4000-a000-000000000001', 900, 135);
  raise exception 'FALLO: no se abre un pedido nuevo';
exception when invalid_parameter_value then null; end $$;
select pg_temp.as_user('14a00000-0000-4000-a000-000000000004');
do $$ begin
  perform public.claim_free_artifact('14b00000-0000-4000-a000-000000000002');
  raise exception 'FALLO: ni se regala';
exception when invalid_parameter_value then null; end $$;
reset role;
select pg_temp.as_user('14a00000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) from public.my_library()) = 1, 'la compradora conserva su compra');
reset role;
select pg_temp.as_user('14a00000-0000-4000-a000-000000000001');
select pg_temp.check((select suspension_reason from public.my_account()) like 'Investigación%', 'la suspendida ve el motivo');
reset role;

select pg_temp.as_user('14a00000-0000-4000-a000-000000000003');
select public.admin_set_suspension('14a00000-0000-4000-a000-000000000001', false);
reset role;
select pg_temp.check(public.artifact_purchasable('14b00000-0000-4000-a000-000000000001'), 'reactivada vuelve a vender');
select pg_temp.check((select count(*) from public.audit_log where action in ('user.suspend', 'user.reinstate')) >= 2, 'queda auditado');

-- ---------- Cierre ----------
select pg_temp.as_user('14a00000-0000-4000-a000-000000000003');
do $$ begin
  perform public.close_my_account();
  raise exception 'FALLO: un admin no cierra su cuenta aquí';
exception when invalid_parameter_value then null; end $$;
reset role;

select pg_temp.as_user('14a00000-0000-4000-a000-000000000001');
select public.close_my_account();
select public.close_my_account();
do $$ begin
  update public.profiles set display_name = 'Vuelta' where id = auth.uid();
  raise exception 'FALLO: una cuenta cerrada no se edita';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.check((select closed_at is not null and display_name is null and username like 'cuenta\_%'
                        from public.profiles where id = '14a00000-0000-4000-a000-000000000001'), 'perfil anonimizado');
select pg_temp.check((select count(*) from public.artifacts
                       where creator_id = '14a00000-0000-4000-a000-000000000001' and status = 'archived') = 2,
  'lo que vendía se retira');
select pg_temp.check((select count(*) from public.orders o join public.artifacts a on a.id = o.artifact_id
                       where a.creator_id = '14a00000-0000-4000-a000-000000000001') = 2, 'los pedidos se conservan');
select pg_temp.as_user('14a00000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) from public.my_library()) = 1, 'quien compró lo conserva');
reset role;

rollback;
