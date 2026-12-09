-- V12: devoluciones, desistimiento y conformidad (SUP-04, SUP-05).
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('d1000000-0000-4000-a000-000000000001', 'dev-vende@example.com', '{}'),
  ('d1000000-0000-4000-a000-000000000002', 'dev-compra@example.com', '{}'),
  ('d1000000-0000-4000-a000-000000000003', 'dev-soporte@example.com', '{}'),
  ('d1000000-0000-4000-a000-000000000004', 'dev-finanzas@example.com', '{}'),
  ('d1000000-0000-4000-a000-000000000005', 'dev-otra@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now() - interval '200 days', stripe_account_id = 'acct_Dev1',
       charges_enabled = true, payouts_enabled = true
 where id = 'd1000000-0000-4000-a000-000000000001';
insert into public.staff_roles (user_id, role) values
  ('d1000000-0000-4000-a000-000000000003', 'support'),
  ('d1000000-0000-4000-a000-000000000004', 'finance');
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('e1000000-0000-4000-a000-000000000001', 'd1000000-0000-4000-a000-000000000001', 'dev-uno', 'Dev uno', 900, 'approved', now()),
  ('e1000000-0000-4000-a000-000000000002', 'd1000000-0000-4000-a000-000000000001', 'dev-dos', 'Dev dos', 1000, 'approved', now());
insert into public.orders (id, buyer_id, artifact_id, amount_cents, platform_fee_cents, platform_fee_bps, withdrawal_waiver_accepted_at) values
  ('f1000000-0000-4000-a000-000000000001', 'd1000000-0000-4000-a000-000000000002', 'e1000000-0000-4000-a000-000000000001', 900, 180, 2000, now()),
  ('f1000000-0000-4000-a000-000000000002', 'd1000000-0000-4000-a000-000000000002', 'e1000000-0000-4000-a000-000000000002', 1000, 200, 2000, null);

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
create function pg_temp.account(o uuid, acc public.ledger_account) returns bigint language sql as $$
  select coalesce(sum(l.credit_cents - l.debit_cents), 0)::bigint
    from public.ledger_entries e join public.ledger_lines l on l.entry_id = e.id
   where e.order_id = o and l.account = acc
$$;

select pg_temp.as_server();
select * from public.stripe_checkout_completed('f1000000-0000-4000-a000-000000000001', 'cs_d1', 'pi_d1', 900, 156);
select * from public.stripe_checkout_completed('f1000000-0000-4000-a000-000000000002', 'cs_d2', 'pi_d2', 1000, 174);
reset role;

-- ---------- Pedir una devolución ----------
select pg_temp.as_user('d1000000-0000-4000-a000-000000000005');
do $$ begin
  perform public.request_refund('f1000000-0000-4000-a000-000000000001', 'not_conforming', 'No abre la segunda pantalla.');
  raise exception 'FALLO: nadie pide devoluciones de pedidos ajenos';
exception when no_data_found then null; end $$;
reset role;

select pg_temp.as_user('d1000000-0000-4000-a000-000000000002');
create temp table sol on commit drop as
  select * from public.request_refund('f1000000-0000-4000-a000-000000000001', 'not_conforming',
                                      'El panel de resumen no carga los datos de ejemplo.');
grant select on sol to public;
do $$ begin
  perform public.request_refund('f1000000-0000-4000-a000-000000000001', 'other', 'Otra vez la misma petición.');
  raise exception 'FALLO: una sola solicitud en curso por pedido';
exception when unique_violation then null; end $$;
do $$ begin
  perform public.request_refund('f1000000-0000-4000-a000-000000000002', 'withdrawal', 'corto');
  raise exception 'FALLO: hay que explicar el motivo';
exception when invalid_parameter_value then null; end $$;
select pg_temp.check((select count(*) = 1 and bool_and(status = 'open') from public.my_refund_requests('f1000000-0000-4000-a000-000000000001')),
  'la persona ve su solicitud');
reset role;
select pg_temp.check((select consent_given and within_withdrawal_period and due_at > now() + interval '71 hours'
                        from public.refund_requests where id = (select request_id from sol)),
  'se guarda el consentimiento, el plazo y la fecha límite para decidir');
select pg_temp.check((select category = 'refund' and order_id = 'f1000000-0000-4000-a000-000000000001'
                        from public.tickets where id = (select ticket_id from sol)),
  'se abre un caso de soporte enlazado al pedido (acuse)');
select pg_temp.check((select count(*) = 2 from public.ticket_messages where ticket_id = (select ticket_id from sol)),
  'el caso lleva la petición y el acuse');

-- Desistimiento sin consentimiento previo: válido y señalado.
select pg_temp.as_user('d1000000-0000-4000-a000-000000000002');
create temp table des on commit drop as
  select * from public.request_refund('f1000000-0000-4000-a000-000000000002', 'withdrawal',
                                      'Quiero desistir de la compra, no la he usado.');
grant select on des to public;
reset role;
select pg_temp.check((select not consent_given and within_withdrawal_period from public.refund_requests where id = (select request_id from des)),
  'desistimiento sin consentimiento y en plazo');
select pg_temp.check((select category = 'withdrawal' from public.tickets where id = (select ticket_id from des)),
  'el caso va como desistimiento');
select pg_temp.check((select bool_or(body like '%desistimiento es válido%') from public.ticket_messages where ticket_id = (select ticket_id from des)),
  'el acuse le confirma que su desistimiento es válido');

-- ---------- Soporte: rechazo motivado, sin poder devolver dinero ----------
select pg_temp.as_user('d1000000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) = 2 from public.admin_refund_requests()), 'soporte ve las solicitudes');
do $$ begin
  perform public.admin_decide_refund((select request_id from sol), 'price_reduction', 300, 'Rebaja por el fallo');
  raise exception 'FALLO: soporte no devuelve dinero';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_decide_refund((select request_id from sol), 'rejected', null, 'no');
  raise exception 'FALLO: el rechazo se motiva';
exception when invalid_parameter_value then null; end $$;
select public.admin_decide_refund((select request_id from sol), 'rejected', null,
                                  'Los datos de ejemplo cargan al pulsar «Importar»: está en la guía.');
reset role;
select pg_temp.check((select status = 'rejected' and decision_reason like 'Los datos%' from public.refund_requests where id = (select request_id from sol)),
  'rechazo con motivo');
select pg_temp.check((select bool_or(body like '%vías de reclamación%') from public.ticket_messages where ticket_id = (select ticket_id from sol)),
  'el rechazo le dice cómo reclamar');

-- ---------- Finanzas: reducción del precio (devolución parcial) ----------
select pg_temp.as_user('d1000000-0000-4000-a000-000000000002');
create temp table sol2 on commit drop as
  select * from public.request_refund('f1000000-0000-4000-a000-000000000001', 'not_conforming',
                                      'Sigue sin cargar tras pulsar Importar.');
grant select on sol2 to public;
reset role;
select pg_temp.as_user('d1000000-0000-4000-a000-000000000004');
do $$ begin
  perform public.admin_decide_refund((select request_id from sol2), 'price_reduction', 901, null);
  raise exception 'FALLO: no se devuelve más de lo cobrado';
exception when invalid_parameter_value then null; end $$;
create temp table dec on commit drop as
  select * from public.admin_decide_refund((select request_id from sol2), 'price_reduction', 300, 'Rebaja por la función que falla.');
grant select on dec to public;
select pg_temp.check((select refund_cents = 300 and payment_intent = 'pi_d1' and creator_share_cents = 198 from dec),
  'aprueba 3 €; el creador aporta su parte (596 × 300 / 900 = 198)');
reset role;
select pg_temp.as_server();
select public.refund_request_sent((select request_id from sol2), 're_1', true);
select pg_temp.check(not public.stripe_charge_refunded('pi_d1', false, 300), 'el aviso parcial no retira el pedido');
select pg_temp.check(not public.stripe_charge_refunded('pi_d1', false, 300), 'el aviso repetido no hace nada');
select public.ledger_transfer_reversed('f1000000-0000-4000-a000-000000000001', 198, 'trr_d1');
reset role;
select pg_temp.check((select status = 'paid' and refunded_cents = 300 from public.orders where id = 'f1000000-0000-4000-a000-000000000001'),
  'pedido pagado con 3 € devueltos');
select pg_temp.check(exists (select 1 from public.entitlements where order_id = 'f1000000-0000-4000-a000-000000000001'),
  'con una rebaja se conserva el acceso');
select pg_temp.check((select status = 'refunded' and stripe_refund_id = 're_1' from public.refund_requests where id = (select request_id from sol2)),
  'solicitud cerrada como devuelta');
-- 1,56 € de IVA y 1,48 € de comisión: un tercio de cada uno.
select pg_temp.check(pg_temp.account('f1000000-0000-4000-a000-000000000001', 'vat_payable') = 156 - 52
                     and pg_temp.account('f1000000-0000-4000-a000-000000000001', 'fee_revenue') = 148 - 49,
  'el libro compensa IVA y comisión en proporción');
select pg_temp.check(pg_temp.balanced(), 'todo cuadra');

-- ---------- Resolución: devolución del resto ----------
select pg_temp.as_user('d1000000-0000-4000-a000-000000000002');
create temp table sol3 on commit drop as
  select * from public.request_refund('f1000000-0000-4000-a000-000000000001', 'not_conforming',
                                      'Ahora tampoco funciona la exportación.');
grant select on sol3 to public;
reset role;
select pg_temp.as_user('d1000000-0000-4000-a000-000000000004');
select pg_temp.check((select refund_cents = 600 and creator_share_cents = 596 - 198
                        from public.admin_decide_refund((select request_id from sol3), 'termination', null, null)),
  'la resolución devuelve lo que queda (6 €)');
reset role;
select pg_temp.check((select status = 'refund_pending' from public.orders where id = 'f1000000-0000-4000-a000-000000000001'),
  'reembolso en trámite hasta que Stripe confirma');
select pg_temp.as_server();
select pg_temp.check(public.stripe_charge_refunded('pi_d1', true, 900), 'devolución total confirmada');
reset role;
select pg_temp.check((select status = 'refunded' and refunded_cents = 900 from public.orders where id = 'f1000000-0000-4000-a000-000000000001'),
  'pedido reembolsado');
select pg_temp.check(not exists (select 1 from public.entitlements where order_id = 'f1000000-0000-4000-a000-000000000001'),
  'y sin acceso');
select pg_temp.check(pg_temp.account('f1000000-0000-4000-a000-000000000001', 'vat_payable') = 0
                     and pg_temp.account('f1000000-0000-4000-a000-000000000001', 'fee_revenue') = 0,
  'IVA y comisión quedan a cero, sin revertir la comisión dos veces');
select pg_temp.check((select count(*) = 2 from public.ledger_entries where order_id = 'f1000000-0000-4000-a000-000000000001' and kind = 'refund'),
  'dos asientos de devolución, uno por cada una');
select pg_temp.check(pg_temp.balanced(), 'todo sigue cuadrando');
select pg_temp.as_user('d1000000-0000-4000-a000-000000000002');
do $$ begin
  perform public.request_refund('f1000000-0000-4000-a000-000000000001', 'other', 'Pedir otra vez lo ya devuelto.');
  raise exception 'FALLO: no se pide lo ya devuelto';
exception when invalid_parameter_value then null; end $$;
reset role;

-- ---------- Error de Stripe: vuelve a decidirse ----------
select pg_temp.as_user('d1000000-0000-4000-a000-000000000004');
select * from public.admin_decide_refund((select request_id from des), 'withdrawal', null, null);
reset role;
select pg_temp.as_server();
select public.refund_request_sent((select request_id from des), null, false);
reset role;
select pg_temp.check((select r.status = 'failed' and o.status = 'paid' from public.refund_requests r join public.orders o on o.id = r.order_id
                       where r.id = (select request_id from des)),
  'con error de Stripe la solicitud queda fallida y el pedido, pagado');
select pg_temp.as_user('d1000000-0000-4000-a000-000000000004');
select pg_temp.check((select refund_cents = 1000 from public.admin_decide_refund((select request_id from des), 'withdrawal', null, null)),
  'se puede volver a aprobar');
reset role;

-- ---------- Disputa con fecha límite ----------
select pg_temp.as_server();
select public.stripe_dispute_opened('pi_d2', 'dp_d2', 1000, now() + interval '7 days');
reset role;
select pg_temp.check((select dispute_due_by > now() + interval '6 days' from public.orders where id = 'f1000000-0000-4000-a000-000000000002'),
  'la disputa guarda su fecha límite');

rollback;
