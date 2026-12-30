-- GTM-05 y TST-05: parar ventas sin perder compras válidas, y piloto por invitación.
begin;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('a3000000-0000-4000-a000-000000000001', 'piloto-admin@example.com', now(), '{}'),
  ('a3000000-0000-4000-a000-000000000002', 'piloto-vende@example.com', now(), '{}'),
  ('a3000000-0000-4000-a000-000000000003', 'Piloto-Invitada@example.com', now(), '{}'),
  ('a3000000-0000-4000-a000-000000000004', 'piloto-fuera@example.com', now(), '{}');
update public.profiles set role = 'admin' where id = 'a3000000-0000-4000-a000-000000000001';
update public.profiles set role = 'creator', creator_since = now(), stripe_account_id = 'acct_Piloto1',
       charges_enabled = true, payouts_enabled = true
 where id = 'a3000000-0000-4000-a000-000000000002';
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('b3000000-0000-4000-a000-000000000001', 'a3000000-0000-4000-a000-000000000002', 'piloto-pago', 'De pago', 900, 'approved', now()),
  ('b3000000-0000-4000-a000-000000000002', 'a3000000-0000-4000-a000-000000000002', 'piloto-gratis', 'Gratis', 0, 'approved', now());

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.as_server() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
end;
$$;
create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;
create function pg_temp.fails(stmt text, expected text, msg text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if sqlerrm like '%' || expected || '%' then return; end if;
    raise exception 'FALLO: % (otro error: %)', msg, sqlerrm;
  end;
  raise exception 'FALLO: %', msg;
end;
$$;

-- ---------- Apagado de serie: todo funciona como antes ----------
create temp table q as
  select * from public.create_checkout_quote('a3000000-0000-4000-a000-000000000004', 'b3000000-0000-4000-a000-000000000001');
create temp table q2 as
  select * from public.create_checkout_quote('a3000000-0000-4000-a000-000000000003', 'b3000000-0000-4000-a000-000000000001');
grant select on q, q2 to service_role;
select pg_temp.as_server();
create temp table o as
  select * from public.create_checkout_order('a3000000-0000-4000-a000-000000000004', (select quote_id from q), true, 'v1', 'v1');
reset role;

-- ---------- Solo el admin, y con motivo ----------
select pg_temp.as_user('a3000000-0000-4000-a000-000000000004');
select pg_temp.fails($$select public.admin_set_sales_paused(true, 'Quiero pararlo todo')$$, '', 'un comprador no para las ventas');
select pg_temp.fails($$select public.admin_invite_pilot(array['yo@example.com'], true)$$, '', 'un comprador no se invita');
select pg_temp.fails($$select * from public.admin_list_pilot_invites()$$, '', 'un comprador no ve los correos');
select pg_temp.fails($$select * from public.pilot_invites$$, 'permission denied', 'la tabla no se lee directamente');
select pg_temp.as_user('a3000000-0000-4000-a000-000000000001');
select pg_temp.fails($$select public.admin_set_sales_paused(true, 'corto')$$, 'motivo', 'parar exige un motivo');
select public.admin_set_sales_paused(true, 'Incidente de prueba en los pagos');
select pg_temp.check((select public.my_purchase_gate(true) = 'paused' and public.my_purchase_gate(false) = 'open'),
  'la parada afecta a lo de pago, no a lo gratuito');
reset role;
select pg_temp.check((select count(*) = 1 from public.audit_log
                       where action = 'sales.paused' and metadata ->> 'reason' like 'Incidente%'),
  'queda en la auditoría con su motivo');

-- ---------- Paradas: ni cotización ni pedido nuevo, pero el pago abierto termina ----------
select pg_temp.as_server();
select pg_temp.fails($$select * from public.create_checkout_quote('a3000000-0000-4000-a000-000000000003', 'b3000000-0000-4000-a000-000000000001')$$,
  'detenidas', 'no se cotiza con las ventas paradas');
select pg_temp.fails($$select * from public.create_checkout_order('a3000000-0000-4000-a000-000000000003', (select quote_id from q2), true, 'v1', 'v1')$$,
  'detenidas', 'una cotización anterior tampoco crea pedido');
select pg_temp.check((select newly_paid from public.stripe_checkout_completed((select order_id from o), 'cs_piloto1', 'pi_piloto1', 900, 0)),
  'el pago que ya estaba abierto se confirma');
reset role;
select pg_temp.check(exists (select 1 from public.entitlements where buyer_id = 'a3000000-0000-4000-a000-000000000004'),
  'y da su acceso');

select pg_temp.as_user('a3000000-0000-4000-a000-000000000001');
select public.admin_set_sales_paused(false, 'Incidente de prueba resuelto');

-- ---------- Piloto por invitación ----------
select pg_temp.fails($$select public.admin_invite_pilot(array['no-es-un-correo'], false)$$, '', 'un correo mal escrito no entra');
select public.admin_invite_pilot(array[' piloto-invitada@EXAMPLE.com ', 'piloto-invitada@example.com'], false);
select public.admin_set_pilot_only(true);
select pg_temp.check(public.my_purchase_gate(true) = 'open', 'el admin siempre puede');
select pg_temp.check((select count(*) = 1 and bool_and(username is not null and not as_creator)
                        from public.admin_list_pilot_invites()),
  'una invitación por correo, ligada a su cuenta');

select pg_temp.as_user('a3000000-0000-4000-a000-000000000003');
select pg_temp.check(public.my_purchase_gate(true) = 'open' and not public.my_creator_gate(),
  'la invitada compra, pero no puede hacerse creadora');
select public.claim_free_artifact('b3000000-0000-4000-a000-000000000002');
select pg_temp.fails($$select public.accept_creator_agreement()$$, 'invitados', 'sin invitación de creador no hay alta');

select pg_temp.as_user('a3000000-0000-4000-a000-000000000004');
select pg_temp.check(public.my_purchase_gate(true) = 'invite' and public.my_purchase_gate(false) = 'invite',
  'quien no está invitada lo ve');
select pg_temp.fails($$select public.claim_free_artifact('b3000000-0000-4000-a000-000000000002')$$, 'invitadas',
  'sin invitación no se consigue lo gratuito');
select pg_temp.check(public.has_entitlement('b3000000-0000-4000-a000-000000000001'),
  'quien ya había comprado conserva su acceso');
reset role;
select pg_temp.as_server();
select pg_temp.fails($$select * from public.create_checkout_quote('a3000000-0000-4000-a000-000000000004', 'b3000000-0000-4000-a000-000000000001')$$,
  '', 'sin invitación no se cotiza');
select * from public.create_checkout_order('a3000000-0000-4000-a000-000000000003', (select quote_id from q2), true, 'v1', 'v1');
reset role;

-- ---------- Invitación de creador y retirada ----------
select pg_temp.as_user('a3000000-0000-4000-a000-000000000001');
select public.admin_invite_pilot(array['piloto-invitada@example.com'], true);
select pg_temp.as_user('a3000000-0000-4000-a000-000000000003');
select pg_temp.check((select role = 'creator' from public.accept_creator_agreement()), 'la creadora invitada se da de alta');
select pg_temp.as_user('a3000000-0000-4000-a000-000000000001');
select public.admin_remove_pilot_invite('Piloto-Invitada@example.com');
select pg_temp.check((select count(*) = 0 from public.admin_list_pilot_invites()), 'la invitación se retira');
select pg_temp.as_user('a3000000-0000-4000-a000-000000000003');
select pg_temp.check(public.my_purchase_gate(true) = 'invite', 'y deja de poder comprar');
reset role;
select pg_temp.check((select role = 'creator' from public.profiles where id = 'a3000000-0000-4000-a000-000000000003'),
  'pero sigue siendo creadora');

rollback;
