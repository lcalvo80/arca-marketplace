-- V11: libro contable (PAY-03, PAY-04, FIN-01).
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('a1000000-0000-4000-a000-000000000001', 'libro-vende@example.com', '{}'),
  ('a1000000-0000-4000-a000-000000000002', 'libro-compra@example.com', '{}'),
  ('a1000000-0000-4000-a000-000000000003', 'libro-finanzas1@example.com', '{}'),
  ('a1000000-0000-4000-a000-000000000004', 'libro-finanzas2@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now() - interval '200 days', stripe_account_id = 'acct_Libro1',
       charges_enabled = true, payouts_enabled = true
 where id = 'a1000000-0000-4000-a000-000000000001';
insert into public.staff_roles (user_id, role) values
  ('a1000000-0000-4000-a000-000000000003', 'finance'),
  ('a1000000-0000-4000-a000-000000000004', 'finance');
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('b1000000-0000-4000-a000-000000000001', 'a1000000-0000-4000-a000-000000000001', 'libro-uno', 'Libro uno', 900, 'approved', now()),
  ('b1000000-0000-4000-a000-000000000002', 'a1000000-0000-4000-a000-000000000001', 'libro-dos', 'Libro dos', 1000, 'approved', now());
insert into public.orders (id, buyer_id, artifact_id, amount_cents, platform_fee_cents, platform_fee_bps) values
  ('c1000000-0000-4000-a000-000000000001', 'a1000000-0000-4000-a000-000000000002', 'b1000000-0000-4000-a000-000000000001', 900, 180, 2000),
  ('c1000000-0000-4000-a000-000000000002', 'a1000000-0000-4000-a000-000000000002', 'b1000000-0000-4000-a000-000000000002', 1000, 200, 2000);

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
create function pg_temp.balanced() returns boolean language sql as $$
  select coalesce(bool_and(d = c), true) from (
    select e.id, sum(l.debit_cents) d, sum(l.credit_cents) c
      from public.ledger_entries e join public.ledger_lines l on l.entry_id = e.id group by e.id) t
$$;
create function pg_temp.creator_balance() returns bigint language sql as $$
  select coalesce(sum(credit_cents - debit_cents), 0)::bigint from public.ledger_lines
   where account = 'creator_payable' and creator_id = 'a1000000-0000-4000-a000-000000000001'
$$;

-- ---------- Venta: asientos de venta y transferencia, sin duplicar ----------
select pg_temp.as_server();
select * from public.stripe_checkout_completed('c1000000-0000-4000-a000-000000000001', 'cs_l1', 'pi_l1', 900, 156);
select * from public.stripe_checkout_completed('c1000000-0000-4000-a000-000000000001', 'cs_l1', 'pi_l1', 900, 156);
reset role;
select pg_temp.check((select count(*) = 2 from public.ledger_entries where order_id = 'c1000000-0000-4000-a000-000000000001'),
  'una venta: asiento de venta y de transferencia, aunque el aviso se repita');
-- 9 € con 1,56 € de IVA: comisión 1,48 €, creador 5,96 €.
select pg_temp.check((select bool_and(case account when 'stripe_balance' then debit_cents = 900
                                                  when 'vat_payable' then credit_cents = 156
                                                  when 'fee_revenue' then credit_cents = 148
                                                  when 'creator_payable' then credit_cents = 596 end)
                        from public.ledger_lines l join public.ledger_entries e on e.id = l.entry_id
                       where e.event_key = 'sale:c1000000-0000-4000-a000-000000000001'),
  'la venta reparte importe, IVA, comisión y parte del creador');
select pg_temp.check(pg_temp.balanced(), 'cada asiento cuadra');
select pg_temp.check(pg_temp.creator_balance() = 0, 'tras la transferencia, Glivik no debe nada al creador');

-- ---------- Solo anotación ----------
do $$ begin
  update public.ledger_lines set debit_cents = 1 where id = (select min(id) from public.ledger_lines);
  raise exception 'FALLO: una línea no se edita';
exception when object_not_in_prerequisite_state then null; end $$;
do $$ begin
  delete from public.ledger_entries where id = (select min(id) from public.ledger_entries);
  raise exception 'FALLO: un asiento no se borra';
exception when object_not_in_prerequisite_state then null; end $$;
do $$ begin
  insert into public.ledger_entries (event_key, kind) values ('prueba:descuadre', 'adjustment');
  insert into public.ledger_lines (entry_id, account, debit_cents)
  values ((select id from public.ledger_entries where event_key = 'prueba:descuadre'), 'adjustments', 100);
  set constraints all immediate;
  raise exception 'FALLO: un asiento descuadrado no entra';
exception when check_violation then null; end $$;
set constraints all deferred;

-- Los usuarios no ven ni escriben el libro.
select pg_temp.as_user('a1000000-0000-4000-a000-000000000002');
do $$ begin
  perform 1 from public.ledger_entries;
  raise exception 'FALLO: el libro no es visible';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.ledger_post('x:1', 'adjustment', null, null, 'EUR', '', '[]'::jsonb);
  raise exception 'FALLO: nadie anota directamente';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from public.admin_ledger_balances();
  raise exception 'FALLO: los saldos son de finanzas';
exception when insufficient_privilege then null; end $$;
reset role;

-- ---------- Reembolso: compensa sin borrar y recupera del creador ----------
select pg_temp.as_server();
select public.stripe_charge_refunded('pi_l1', true);
select pg_temp.check(not public.stripe_charge_refunded('pi_l1', true), 'reembolso repetido: nada');
select pg_temp.check(public.ledger_transfer_reversed('c1000000-0000-4000-a000-000000000001', 596, 'trr_1'),
  'se anota lo recuperado del creador');
select pg_temp.check(not public.ledger_transfer_reversed('c1000000-0000-4000-a000-000000000001', 596, 'trr_1'),
  'recuperación repetida: nada');
reset role;
select pg_temp.check((select count(*) = 4 from public.ledger_entries where order_id = 'c1000000-0000-4000-a000-000000000001'),
  'el reembolso añade asientos y no borra la venta');
select pg_temp.check(pg_temp.creator_balance() = 0, 'saldo del creador cuadrado tras el reembolso');
select pg_temp.check((select sum(debit_cents - credit_cents) = 0 from public.ledger_lines l
                        join public.ledger_entries e on e.id = l.entry_id
                       where e.order_id = 'c1000000-0000-4000-a000-000000000001' and l.account in ('vat_payable', 'fee_revenue')),
  'IVA y comisión de la venta reembolsada se anulan');

-- ---------- Disputa perdida ----------
select pg_temp.as_server();
select * from public.stripe_checkout_completed('c1000000-0000-4000-a000-000000000002', 'cs_l2', 'pi_l2', 1000, 174);
select pg_temp.check(public.stripe_dispute_opened('pi_l2', 'dp_1', 1000), 'disputa abierta');
select pg_temp.check(not public.stripe_dispute_opened('pi_l2', 'dp_1', 1000), 'aviso repetido de disputa: nada');
reset role;
select pg_temp.check((select status = 'disputed' from public.orders where id = 'c1000000-0000-4000-a000-000000000002'),
  'pedido en disputa');
select pg_temp.as_server();
select pg_temp.check(public.stripe_dispute_closed('pi_l2', 'dp_1', false), 'disputa perdida');
select pg_temp.check(not public.stripe_dispute_closed('pi_l2', 'dp_1', false), 'cierre repetido: nada');
reset role;
select pg_temp.check((select status = 'refunded' from public.orders where id = 'c1000000-0000-4000-a000-000000000002'),
  'una disputa perdida retira la venta');
select pg_temp.check(not exists (select 1 from public.entitlements where order_id = 'c1000000-0000-4000-a000-000000000002'),
  'y el acceso');
-- El creador ya cobró su parte (8 € − 1,74 IVA… = 6,61 €) y ahora la debe.
select pg_temp.check(pg_temp.creator_balance() = -661, 'tras perder la disputa, el creador debe su parte');
select pg_temp.check((select sum(debit_cents - credit_cents) = 0 from public.ledger_lines where account = 'dispute_hold'),
  'nada queda retenido');
select pg_temp.check(pg_temp.balanced(), 'todo sigue cuadrando');

-- ---------- Ajuste manual con doble aprobación ----------
select pg_temp.as_user('a1000000-0000-4000-a000-000000000003');
create temp table aj on commit drop as
  select public.admin_request_adjustment('a1000000-0000-4000-a000-000000000001', 661,
                                         'Glivik asume la disputa perdida del pedido 2') as id;
grant select on aj to public;
do $$ begin
  perform public.admin_decide_adjustment((select id from aj), true);
  raise exception 'FALLO: quien propone no aprueba';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.check(pg_temp.creator_balance() = -661, 'sin aprobar no se anota');
select pg_temp.as_user('a1000000-0000-4000-a000-000000000004');
select public.admin_decide_adjustment((select id from aj), true);
select pg_temp.check((select count(*) = 1 from public.admin_list_adjustments() where approved), 'ajuste aprobado');
do $$ begin
  perform public.admin_decide_adjustment((select id from aj), true);
  raise exception 'FALLO: no se decide dos veces';
exception when invalid_parameter_value then null; end $$;
select pg_temp.check((select bool_and(balance_cents is not null) from public.admin_ledger_balances()), 'finanzas ve los saldos');
reset role;
select pg_temp.check(pg_temp.creator_balance() = 0, 'el ajuste deja el saldo a cero');

-- ---------- El creador ve su saldo por conceptos ----------
select pg_temp.as_user('a1000000-0000-4000-a000-000000000001');
select pg_temp.check((select sales_net_cents = 596 + 661 and transferred_cents = 596 + 661 and recovered_cents = 596
                             and refunded_cents = 596 + 661 and adjustments_cents = 661 and balance_cents = 0
                        from public.my_ledger_summary()),
  'resumen del creador: ventas, transferido, recuperado, devuelto, ajustes y saldo');
reset role;

rollback;
