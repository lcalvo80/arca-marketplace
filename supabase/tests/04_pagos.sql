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
  perform public.create_checkout_order(auth.uid(), gen_random_uuid(), true, 't', 'r');
  raise exception 'FALLO: un usuario no crea pedidos directamente';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.create_checkout_quote(auth.uid(), '70000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: un usuario no cotiza directamente';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform 1 from public.checkout_quotes;
  raise exception 'FALLO: las cotizaciones no son visibles';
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
select pg_temp.check(public.creator_fee_bps('60000000-0000-4000-a000-000000000001') = 2000, 'comisión general 20 %');
select pg_temp.check(public.creator_fee_bps('60000000-0000-4000-a000-000000000003') = 0, 'fundadora en su periodo: 0 %');
reset role;
update public.profiles set creator_since = now() - interval '91 days' where id = '60000000-0000-4000-a000-000000000003';
update public.profiles set custom_fee_bps = 500 where id = '60000000-0000-4000-a000-000000000001';
select pg_temp.as_server();
select pg_temp.check(public.creator_fee_bps('60000000-0000-4000-a000-000000000003') = 2000, 'fundadora tras su periodo: general');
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
  perform public.create_checkout_quote('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: sin cobros activos no se vende';
exception when no_data_found then null; end $$;
select pg_temp.check(public.stripe_account_updated('acct_Vende1', true, true), 'Stripe activa los cobros');
select pg_temp.check(not public.stripe_account_updated('acct_Desconocida', true, true), 'cuenta desconocida: nada');
reset role;
select pg_temp.as_user('60000000-0000-4000-a000-000000000001');
select pg_temp.check((select has_account and charges_enabled and payouts_enabled and fee_bps = 2000 from public.my_payout_status()),
  'la creadora ve su estado de cobros');
reset role;
select pg_temp.check(public.artifact_purchasable('70000000-0000-4000-a000-000000000001'), 'ya se puede comprar');
select pg_temp.check(not public.artifact_purchasable('70000000-0000-4000-a000-000000000002'), 'lo gratis no se compra');

-- ---------- Cotizar y crear pedido (ORD-01, ORD-02) ----------
select pg_temp.as_server();
do $$ begin
  perform public.create_checkout_quote('60000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: nadie compra lo suyo';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.create_checkout_quote('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000002');
  raise exception 'FALLO: lo gratis no pasa por caja';
exception when no_data_found then null; end $$;
create temp table cot on commit drop as
  select * from public.create_checkout_quote('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001');
grant select on cot to public;
select pg_temp.check((select amount_cents = 900 and currency = 'EUR' and open_order_id is null
                             and expires_at between now() + interval '14 minutes' and now() + interval '16 minutes' from cot),
  'la cotización congela el precio 15 minutos');
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000002', (select quote_id from cot), false, 'terminos@1', 'reembolsos@1');
  raise exception 'FALLO: sin aceptar el desistimiento no hay pedido';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000002', (select quote_id from cot), true, '', 'reembolsos@1');
  raise exception 'FALLO: sin versión de los términos no hay pedido';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000003', (select quote_id from cot), true, 'terminos@1', 'reembolsos@1');
  raise exception 'FALLO: la cotización de otra persona no sirve';
exception when no_data_found then null; end $$;
reset role;
-- Cotización caducada y precio cambiado: hay que volver a confirmar.
update public.checkout_quotes set created_at = now() - interval '20 minutes', expires_at = now() - interval '1 minute'
 where id = (select quote_id from cot);
select pg_temp.as_server();
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000002', (select quote_id from cot), true, 'terminos@1', 'reembolsos@1');
  raise exception 'FALLO: una cotización caducada no crea pedido';
exception when raise_exception then null; end $$;
reset role;
drop table cot;
select pg_temp.as_server();
create temp table cot on commit drop as
  select * from public.create_checkout_quote('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001');
grant select on cot to public;
reset role;
update public.artifacts set price_cents = 1200 where id = '70000000-0000-4000-a000-000000000001';
select pg_temp.as_server();
do $$ begin
  perform public.create_checkout_order('60000000-0000-4000-a000-000000000002', (select quote_id from cot), true, 'terminos@1', 'reembolsos@1');
  raise exception 'FALLO: con el precio cambiado no se cobra el antiguo';
exception when raise_exception then null; end $$;
reset role;
update public.artifacts set price_cents = 900 where id = '70000000-0000-4000-a000-000000000001';
drop table cot;
select pg_temp.as_server();
create temp table cot on commit drop as
  select * from public.create_checkout_quote('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001');
grant select on cot to public;
create temp table pedido on commit drop as
  select * from public.create_checkout_order('60000000-0000-4000-a000-000000000002', (select quote_id from cot), true, 'terminos@2026-12-07', 'reembolsos@2026-12-07');
grant select on pedido to public;
select pg_temp.check((select amount_cents = 900 and fee_cents = 180 and destination = 'acct_Vende1' and slug = 'de-pago'
                             and checkout_url is null from pedido),
  'pedido con importe, comisión (20 % de 9 €) y destino');
select pg_temp.check((select status = 'pending' and withdrawal_waiver_accepted_at is not null and consented_at is not null
                             and terms_version = 'terminos@2026-12-07' and refunds_version = 'reembolsos@2026-12-07'
                             and quote_id = (select quote_id from cot)
                        from public.orders where id = (select order_id from pedido)),
  'el pedido queda pendiente y guarda la renuncia y las versiones aceptadas');
-- Doble clic: misma cotización, mismo pedido y, una vez creada, la misma sesión.
select public.attach_checkout_session((select order_id from pedido), 'cs_test_1', 'https://checkout.stripe.com/c/pay/cs_test_1', now() + interval '30 minutes');
select pg_temp.check((select order_id = (select order_id from pedido) and checkout_url = 'https://checkout.stripe.com/c/pay/cs_test_1'
                        from public.create_checkout_order('60000000-0000-4000-a000-000000000002', (select quote_id from cot), true, 'terminos@2026-12-07', 'reembolsos@2026-12-07')),
  'el doble clic devuelve el mismo pedido y la misma sesión');
-- Otra pestaña (otra cotización) continúa el pago en curso en vez de abrir otro.
select pg_temp.check((select open_order_id = (select order_id from pedido)
                        from public.create_checkout_quote('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001')),
  'la cotización avisa del pago en curso');
select pg_temp.check((select o.order_id = (select order_id from pedido)
                        from public.create_checkout_quote('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001') q,
                             lateral public.create_checkout_order('60000000-0000-4000-a000-000000000002', q.quote_id, true, 'terminos@2026-12-07', 'reembolsos@2026-12-07') o),
  'otra pestaña continúa el mismo pedido');
reset role;
select pg_temp.check((select count(*) = 1 from public.orders where buyer_id = '60000000-0000-4000-a000-000000000002'),
  'un solo pedido pese a los reintentos');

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
-- 9 € con 1,56 € de IVA: comisión final 20 % de 7,44 € = 1,48 €. Se transfirieron
-- 7,20 € (9 − 1,80 provisional); el creador debe quedarse 5,96 €: se recuperan 1,24 €.
select pg_temp.check((select newly_paid and transfer_reversal_cents = 124
                        from public.stripe_checkout_completed((select order_id from pedido), 'cs_test_1', 'pi_test_1', 900, 156)),
  'el primer aviso marca el pedido como pagado y calcula el ajuste');
select pg_temp.check((select not newly_paid and transfer_reversal_cents = 124
                        from public.stripe_checkout_completed((select order_id from pedido), 'cs_test_1', 'pi_test_1', 900, 156)),
  'el aviso repetido no cambia nada y repite el mismo ajuste');
reset role;
select pg_temp.check((select status = 'paid' and tax_cents = 156 and platform_fee_cents = 148 and platform_fee_bps = 2000
                             and stripe_payment_intent_id = 'pi_test_1'
                        from public.orders where id = (select order_id from pedido)), 'pedido pagado con IVA');
select pg_temp.check((select sales_count = 1 from public.artifacts where id = '70000000-0000-4000-a000-000000000001'),
  'la venta se cuenta una sola vez');
select pg_temp.as_user('60000000-0000-4000-a000-000000000002');
select pg_temp.check(public.has_entitlement('70000000-0000-4000-a000-000000000001'), 'tras pagar hay acceso');
reset role;
select pg_temp.as_server();
do $$ begin
  perform public.create_checkout_quote('60000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: no se compra dos veces';
exception when unique_violation then null; end $$;

-- ---------- Webhook: caducada, en proceso, fallida y pago tardío (ORD-04) ----------
reset role;
insert into public.orders (id, buyer_id, artifact_id, amount_cents) values
  ('80000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000000001', 900),
  ('80000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000000001', 900);
select pg_temp.as_server();
select pg_temp.check(public.stripe_checkout_expired('80000000-0000-4000-a000-000000000001'), 'pedido caducado');
select pg_temp.check(not public.stripe_checkout_expired((select order_id from pedido)), 'un pedido pagado no caduca');
select pg_temp.check(public.stripe_checkout_processing('80000000-0000-4000-a000-000000000002', 'cs_lento'), 'pago diferido en proceso');
select pg_temp.check(not public.stripe_checkout_expired('80000000-0000-4000-a000-000000000002'), 'un pago en proceso no caduca');
reset role;
select pg_temp.check((select status = 'expired' from public.orders where id = '80000000-0000-4000-a000-000000000001'),
  'queda como caducado');
select pg_temp.check((select status = 'processing' and stripe_checkout_session_id = 'cs_lento'
                        from public.orders where id = '80000000-0000-4000-a000-000000000002'), 'queda en proceso');
select pg_temp.as_user('60000000-0000-4000-a000-000000000003');
select pg_temp.check(not public.has_entitlement('70000000-0000-4000-a000-000000000001'), 'en proceso no hay acceso');
do $$ begin
  perform public.close_my_account();
  raise exception 'FALLO: con un pago en proceso no se cierra la cuenta';
exception when object_not_in_prerequisite_state then null; end $$;
reset role;
select pg_temp.as_server();
select pg_temp.check(public.stripe_checkout_failed('80000000-0000-4000-a000-000000000002'), 'el pago diferido falla');
select pg_temp.check(not public.stripe_checkout_failed('80000000-0000-4000-a000-000000000002'), 'el fallo repetido no hace nada');
reset role;
select pg_temp.check((select status = 'failed' from public.orders where id = '80000000-0000-4000-a000-000000000002'),
  'queda como fallido');
-- Pago tardío sobre una sesión que ya se dio por caducada: se respeta el pago.
select pg_temp.as_server();
select pg_temp.check((select newly_paid from public.stripe_checkout_completed('80000000-0000-4000-a000-000000000001', 'cs_tarde', 'pi_tarde', 900, 156)),
  'el pago tardío cuenta');
reset role;
select pg_temp.check((select status = 'paid' and status_changed_at is not null from public.orders where id = '80000000-0000-4000-a000-000000000001'),
  'el pedido caducado pasa a pagado');
-- Se deja como estaba para el resto de comprobaciones.
delete from public.entitlements where order_id = '80000000-0000-4000-a000-000000000001';
update public.artifacts set sales_count = sales_count - 1 where id = '70000000-0000-4000-a000-000000000001';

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
select pg_temp.check((select count(*) = 5 from public.audit_log
                       where action in ('order.paid', 'order.partial_refund', 'order.refunded', 'payout.failed')),
  'todo queda en la auditoría');

-- ---------- Gratis ----------
select pg_temp.as_user('60000000-0000-4000-a000-000000000002');
select public.claim_free_artifact('70000000-0000-4000-a000-000000000002');
select pg_temp.check(public.has_entitlement('70000000-0000-4000-a000-000000000002'), 'conseguir gratis da acceso');
reset role;

rollback;
