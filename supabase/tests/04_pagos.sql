-- Fase 5: pagos, comisiones, webhook de Stripe y reembolsos.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('60000000-0000-4000-a000-000000000001', 'vende@example.com', '{}'),
  ('60000000-0000-4000-a000-000000000002', 'compra@example.com', '{}'),
  ('60000000-0000-4000-a000-000000000003', 'fundadora@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now() - interval '200 days'
 where id = '60000000-0000-4000-a000-000000000001';
update public.profiles set role = 'creator', creator_since = now() - interval '10 days', is_founding_creator = true
 where id = '60000000-0000-4000-a000-000000000003';
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('70000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', 'de-pago', 'De pago', 900, 'approved', now()),
  ('70000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', 'gratis-pago', 'Gratis', 0, 'approved', now()),
  ('70000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000003', 'fundadora', 'Fundadora', 1000, 'approved', now());

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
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

-- ---------- Los usuarios no pueden llamar a las funciones de pago ----------
select pg_temp.as_user('60000000-0000-4000-a000-000000000002');
do $$ begin
  perform public.create_checkout_order(auth.uid(), '70000000-0000-4000-a000-000000000001', true);
  raise exception 'FALLO: un usuario no crea pedidos directamente';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from public.stripe_checkout_completed(gen_random_uuid(), 'cs_x', 'pi_x', 900, 0);
  raise exception 'FALLO: un usuario no marca pedidos como pagados';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.stripe_account_updated('acct_x', true, true);
  raise exception 'FALLO: un usuario no activa cobros';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform 1 from public.stripe_events;
  raise exception 'FALLO: los eventos de Stripe no son visibles';
exception when insufficient_privilege then null; end $$;
select pg_temp.check(not public.artifact_purchasable('70000000-0000-4000-a000-000000000001'),
  'sin cuenta de cobros del creador no se puede comprar');
reset role;

-- ---------- Comisiones ----------
select pg_temp.as_server();
select pg_temp.check(public.creator_fee_bps('60000000-0000-4000-a000-000000000001') = 1500, 'comisión general 15 %');
select pg_temp.check(public.creator_fee_bps('60000000-0000-4000-a000-000000000003') = 0, 'fundadora en su periodo: 0 %');
reset role;
update public.profiles set creator_since = now() - interval '91 days' where id = '60000000-0000-4000-a000-000000000003';
update public.profiles set custom_fee_bps = 500 where id = '60000000-0000-4000-a000-000000000001';
select pg_temp.as_server();
select pg_temp.check(public.creator_fee_bps('60000000-0000-4000-a000-000000000003') = 1500, 'fundadora tras su periodo: general');
select pg_temp.check(public.creator_fee_bps('60000000-0000-4000-a000-000000000001') = 500, 'la comisión propia manda');
reset role;
update public.profiles set custom_fee_bps = null where id = '60000000-0000-4000-a000-000000000001';

-- ---------- Cuenta de cobros ----------
select pg_temp.as_server();
do $$ begin
  perform public.set_stripe_account('60000000-0000-4000-a000-000000000002', 'acct_Comprador');
  raise exception 'FALLO: un comprador no tiene cuenta de cobros';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.set_stripe_account('60000000-0000-4000-a000-000000000001', 'mala; cuenta');
  raise exception 'FALLO: cuenta mal formada';
exception when invalid_parameter_value then null; end $$;
select public.set_stripe_account('60000000-0000-4000-a000-000000000001', 'acct_Vende1');
do $$ begin
  perform public.set_stripe_account('60000000-0000-4000-a000-000000000001', 'acct_Otra');
  raise exception 'FALLO: la cuenta no se cambia una vez creada';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', true);
  raise exception 'FALLO: sin cobros activos no se vende';
exception when invalid_parameter_value then null; end $$;
select pg_temp.check(public.stripe_account_updated('acct_Vende1', true, true), 'Stripe activa los cobros');
select pg_temp.check(not public.stripe_account_updated('acct_Desconocida', true, true), 'cuenta desconocida: nada');
reset role;
select pg_temp.as_user('60000000-0000-4000-a000-000000000001');
select pg_temp.check((select has_account and charges_enabled and payouts_enabled and fee_bps = 1500 from public.my_payout_status()),
  'la creadora ve su estado de cobros');
reset role;
select pg_temp.check(public.artifact_purchasable('70000000-0000-4000-a000-000000000001'), 'ya se puede comprar');
select pg_temp.check(not public.artifact_purchasable('70000000-0000-4000-a000-000000000002'), 'lo gratis no se compra');

-- ---------- Crear pedido ----------
select pg_temp.as_server();
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', false);
  raise exception 'FALLO: sin aceptar el desistimiento no hay pedido';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001', true);
  raise exception 'FALLO: nadie compra lo suyo';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000002', true);
  raise exception 'FALLO: lo gratis no pasa por caja';
exception when invalid_parameter_value then null; end $$;
create temp table pedido on commit drop as
  select * from public.create_checkout_order('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', true);
grant select on pedido to public;
select pg_temp.check((select amount_cents = 900 and fee_cents = 135 and destination = 'acct_Vende1' and slug = 'de-pago' from pedido),
  'pedido con importe, comisión (15 % de 9 €) y destino');
select pg_temp.check((select status = 'pending' and withdrawal_waiver_accepted_at is not null
                        from public.orders where id = (select order_id from pedido)),
  'el pedido queda pendiente y guarda la renuncia');
reset role;

-- El comprador ve su pedido; nadie más (salvo creador y admin).
select pg_temp.as_user('60000000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) = 1 from public.orders where id = (select order_id from pedido)), 'el comprador ve su pedido');
select pg_temp.check(not public.has_entitlement('70000000-0000-4000-a000-000000000001'), 'sin pagar no hay acceso');
reset role;
select pg_temp.as_user('60000000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) = 0 from public.orders where id = (select order_id from pedido)), 'otra persona no lo ve');
reset role;

-- ---------- Webhook: pago completado (dos veces) ----------
select pg_temp.as_server();
-- 9 € con 1,56 € de IVA: comisión final 15 % de 7,44 € = 1,11 €. Se transfirieron
-- 7,65 € (9 − 1,35 provisional); el creador debe quedarse 6,33 €: se recuperan 1,32 €.
select pg_temp.check((select newly_paid and transfer_reversal_cents = 132
                        from public.stripe_checkout_completed((select order_id from pedido), 'cs_test_1', 'pi_test_1', 900, 156)),
  'el primer aviso marca el pedido como pagado y calcula el ajuste');
select pg_temp.check((select not newly_paid and transfer_reversal_cents = 132
                        from public.stripe_checkout_completed((select order_id from pedido), 'cs_test_1', 'pi_test_1', 900, 156)),
  'el aviso repetido no cambia nada y repite el mismo ajuste');
reset role;
select pg_temp.check((select status = 'paid' and tax_cents = 156 and platform_fee_cents = 111 and platform_fee_bps = 1500
                             and stripe_payment_intent_id = 'pi_test_1'
                        from public.orders where id = (select order_id from pedido)), 'pedido pagado con IVA');
select pg_temp.check((select sales_count = 1 from public.artifacts where id = '70000000-0000-4000-a000-000000000001'),
  'la venta se cuenta una sola vez');
select pg_temp.as_user('60000000-0000-4000-a000-000000000002');
select pg_temp.check(public.has_entitlement('70000000-0000-4000-a000-000000000001'), 'tras pagar hay acceso');
reset role;
select pg_temp.as_server();
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001', true);
  raise exception 'FALLO: no se compra dos veces';
exception when unique_violation then null; end $$;

-- ---------- Webhook: sesión caducada ----------
reset role;
insert into public.orders (id, buyer_id, artifact_id, amount_cents)
values ('80000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000000001', 900);
select pg_temp.as_server();
select pg_temp.check(public.stripe_checkout_expired('80000000-0000-4000-a000-000000000001'), 'pedido caducado');
select pg_temp.check(not public.stripe_checkout_expired((select order_id from pedido)), 'un pedido pagado no caduca');
reset role;
select pg_temp.check((select status = 'failed' from public.orders where id = '80000000-0000-4000-a000-000000000001'),
  'queda como fallido');

-- ---------- Webhook: reembolso ----------
select pg_temp.as_server();
select pg_temp.check(not public.stripe_charge_refunded('pi_test_1', false), 'un reembolso parcial no retira el acceso');
select pg_temp.check(public.stripe_charge_refunded('pi_test_1', true), 'reembolso total');
select pg_temp.check(not public.stripe_charge_refunded('pi_test_1', true), 'el reembolso repetido no hace nada');
do $$ begin
  perform public.stripe_charge_refunded('pi_desconocido', true);
  raise exception 'FALLO: pago desconocido';
exception when no_data_found then null; end $$;
select public.stripe_payout_failed('acct_Vende1', 'po_1', 'insufficient_funds');
reset role;
select pg_temp.check((select status = 'refunded' from public.orders where id = (select order_id from pedido)), 'pedido reembolsado');
select pg_temp.check((select sales_count = 0 from public.artifacts where id = '70000000-0000-4000-a000-000000000001'),
  'la venta se descuenta');
select pg_temp.check(not exists (select 1 from public.entitlements where buyer_id = '60000000-0000-4000-a000-000000000002'
                                   and artifact_id = '70000000-0000-4000-a000-000000000001'), 'se retira el acceso');
select pg_temp.check((select count(*) = 4 from public.audit_log
                       where action in ('order.paid', 'order.partial_refund', 'order.refunded', 'payout.failed')),
  'todo queda en la auditoría');

-- ---------- Gratis ----------
select pg_temp.as_user('60000000-0000-4000-a000-000000000002');
select public.claim_free_artifact('70000000-0000-4000-a000-000000000002');
select pg_temp.check(public.has_entitlement('70000000-0000-4000-a000-000000000002'), 'conseguir gratis da acceso');
reset role;

rollback;
