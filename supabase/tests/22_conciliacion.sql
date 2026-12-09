-- PAY-05: conciliación diaria (incidencias, reejecución idempotente y cierre con evidencia).
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('a2200000-0000-4000-a000-000000000001', 'conc-vende@example.com', '{}'),
  ('a2200000-0000-4000-a000-000000000002', 'conc-compra@example.com', '{}'),
  ('a2200000-0000-4000-a000-000000000003', 'conc-finanzas@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now() - interval '200 days', stripe_account_id = 'acct_Conc1',
       charges_enabled = true, payouts_enabled = true
 where id = 'a2200000-0000-4000-a000-000000000001';
insert into public.staff_roles (user_id, role) values ('a2200000-0000-4000-a000-000000000003', 'finance');
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('b2200000-0000-4000-a000-000000000001', 'a2200000-0000-4000-a000-000000000001', 'conc-uno', 'Conciliación uno', 900, 'approved', now());
insert into public.orders (id, buyer_id, artifact_id, amount_cents, platform_fee_cents, platform_fee_bps) values
  ('c2200000-0000-4000-a000-000000000001', 'a2200000-0000-4000-a000-000000000002', 'b2200000-0000-4000-a000-000000000001', 900, 180, 2000);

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

-- ---------- Pedido atascado: aparece para preguntar a Stripe ----------
update public.orders set stripe_checkout_session_id = 'cs_conc1', status_changed_at = now() - interval '2 hours'
 where id = 'c2200000-0000-4000-a000-000000000001';
-- El disparador pone la fecha al cambiar el estado, no aquí: forzamos la antigüedad.
select pg_temp.as_server();
select pg_temp.check((select count(*) = 1 from public.reconciliation_stuck_orders(100)
                       where id = 'c2200000-0000-4000-a000-000000000001' and session_id = 'cs_conc1'),
  'un pago a medias de hace más de una hora se revisa');

-- ---------- Lo que dicen pedido y libro ----------
select * from public.stripe_checkout_completed('c2200000-0000-4000-a000-000000000001', 'cs_conc1', 'pi_conc1', 900, 156);
select pg_temp.check((select ledger_sale_cents = 900 and ledger_refund_cents = 0 and ledger_transfer_cents = 596
                             and amount_cents = 900 and status = 'paid'
                        from public.reconciliation_orders(array['pi_conc1'])),
  'venta, transferencia neta y estado del pedido para comparar con Stripe');
select pg_temp.check((select 'pi_conc1' in (select * from public.reconciliation_refs(now() - interval '1 day'))),
  'un pedido cobrado en la ventana se revisa aunque Stripe no lo liste');

-- ---------- Primera ejecución: una diferencia reciente queda en espera ----------
create temp table run1 as select public.reconciliation_start(now() - interval '3 days') as id;
grant select on run1 to service_role;
select pg_temp.check(public.reconciliation_finish((select id from run1),
  '[{"key":"transfer_mismatch:pi_conc1","kind":"transfer_mismatch","order_id":"c2200000-0000-4000-a000-000000000001","ref":"pi_conc1","expected":596,"actual":720,"young":true},
    {"key":"missed_webhook:pi_conc1","kind":"missed_webhook","ref":"pi_conc1","resolution":"Recuperado desde Stripe"}]'::jsonb,
  array['pi_conc1'], 1) = 1, 'queda una incidencia viva');
reset role;
select pg_temp.check((select status = 'pending' from public.reconciliation_exceptions where key = 'transfer_mismatch:pi_conc1'),
  'reciente: en espera');
select pg_temp.check((select status = 'resolved' and resolution is not null from public.reconciliation_exceptions
                       where key = 'missed_webhook:pi_conc1'), 'el aviso recuperado queda como resuelto, con constancia');
select pg_temp.check((select checked = 1 and recovered = 1 and found = 2 and finished_at is not null
                        from public.reconciliation_runs where id = (select id from run1)), 'la ejecución queda registrada');

-- ---------- Segunda ejecución: sigue igual y ya no es reciente → abierta, sin duplicar ----------
select pg_temp.as_server();
create temp table run2 as select public.reconciliation_start(now() - interval '3 days') as id;
select public.reconciliation_finish((select id from run2),
  '[{"key":"transfer_mismatch:pi_conc1","kind":"transfer_mismatch","ref":"pi_conc1","expected":596,"actual":720}]'::jsonb,
  array['pi_conc1']);
reset role;
select pg_temp.check((select count(*) = 1 and bool_and(status = 'open') from public.reconciliation_exceptions
                       where key = 'transfer_mismatch:pi_conc1'), 'repetir no duplica y pasa a abierta');

-- ---------- Finanzas la asigna y la cierra solo con evidencia ----------
select pg_temp.as_user('a2200000-0000-4000-a000-000000000003');
select public.admin_assign_reconciliation((select id from public.admin_reconciliation(true) where provider_ref = 'pi_conc1'));
select pg_temp.check((select assigned_to_me from public.admin_reconciliation(true) where provider_ref = 'pi_conc1'),
  'queda asignada a quien la revisa');
do $$ begin
  perform public.admin_close_reconciliation((select id from public.admin_reconciliation(true) where provider_ref = 'pi_conc1'), 'ok');
  raise exception 'FALLO: cerrar exige evidencia';
exception when invalid_parameter_value then null; end $$;
select public.admin_close_reconciliation((select id from public.admin_reconciliation(true) where provider_ref = 'pi_conc1'),
  'Reversión trr_123 hecha a mano en Stripe; cuadra con el libro.');
reset role;
select pg_temp.check((select status = 'closed' and closed_by = 'a2200000-0000-4000-a000-000000000003'
                        from public.reconciliation_exceptions where key = 'transfer_mismatch:pi_conc1'), 'cerrada con evidencia');
select pg_temp.check((select count(*) = 1 from public.audit_log where action = 'reconciliation.closed'), 'el cierre queda auditado');

-- Si vuelve a aparecer, una cerrada sigue cerrada (ya se justificó).
select pg_temp.as_server();
create temp table run3 as select public.reconciliation_start(now() - interval '3 days') as id;
select public.reconciliation_finish((select id from run3),
  '[{"key":"transfer_mismatch:pi_conc1","kind":"transfer_mismatch","ref":"pi_conc1","expected":596,"actual":720}]'::jsonb,
  array['pi_conc1']);
reset role;
select pg_temp.check((select status = 'closed' from public.reconciliation_exceptions where key = 'transfer_mismatch:pi_conc1'),
  'una cerrada no se reabre sola');

-- ---------- Reejecución que ya no ve la diferencia: se resuelve sola ----------
select pg_temp.as_server();
create temp table run4 as select public.reconciliation_start(now() - interval '3 days') as id;
select public.reconciliation_finish((select id from run4),
  '[{"key":"refund_mismatch:pi_conc1","kind":"refund_mismatch","ref":"pi_conc1","expected":900,"actual":0}]'::jsonb,
  array['pi_conc1']);
create temp table run5 as select public.reconciliation_start(now() - interval '3 days') as id;
select pg_temp.check(public.reconciliation_finish((select id from run5), '[]'::jsonb, array['pi_conc1']) = 0,
  'sin diferencias no queda nada vivo');
reset role;
select pg_temp.check((select status = 'resolved' and resolved_at is not null from public.reconciliation_exceptions
                       where key = 'refund_mismatch:pi_conc1'), 'resuelta al volver a conciliar');
-- Lo que no se revisó en esa ejecución no se toca.
select pg_temp.as_server();
create temp table run6 as select public.reconciliation_start(now() - interval '3 days') as id;
select public.reconciliation_finish((select id from run6),
  '[{"key":"charge_without_order:pi_otro","kind":"charge_without_order","ref":"pi_otro","expected":500}]'::jsonb,
  array['pi_otro']);
create temp table run7 as select public.reconciliation_start(now() - interval '3 days') as id;
select public.reconciliation_finish((select id from run7), '[]'::jsonb, array['pi_conc1']);
reset role;
select pg_temp.check((select status = 'open' from public.reconciliation_exceptions where key = 'charge_without_order:pi_otro'),
  'solo se resuelve lo que se ha vuelto a revisar');

-- ---------- Permisos ----------
do $$ begin
  set local role authenticated;
  perform public.reconciliation_start(now());
  raise exception 'FALLO: solo el servidor ejecuta la conciliación';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform pg_temp.as_user('a2200000-0000-4000-a000-000000000002');
  perform public.admin_reconciliation(true);
  raise exception 'FALLO: solo finanzas ve las incidencias';
exception when insufficient_privilege then null; end $$;
do $$ begin
  set local role authenticated;
  perform 1 from public.reconciliation_exceptions;
  raise exception 'FALLO: la tabla no se lee directamente';
exception when insufficient_privilege then null; end $$;

rollback;
