-- GTM-04 y ADM-01: los indicadores cuadran con el libro y cada rol ve lo suyo.
begin;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('a3100000-0000-4000-a000-000000000001', 'kpi-admin@example.com', now(), '{}'),
  ('a3100000-0000-4000-a000-000000000002', 'kpi-vende@example.com', now(), '{}'),
  ('a3100000-0000-4000-a000-000000000003', 'kpi-compra@example.com', now(), '{}'),
  ('a3100000-0000-4000-a000-000000000004', 'kpi-modera@example.com', now(), '{}'),
  ('a3100000-0000-4000-a000-000000000005', 'kpi-finanzas@example.com', now(), '{}');
update public.profiles set role = 'admin' where id = 'a3100000-0000-4000-a000-000000000001';
update public.profiles set role = 'creator', creator_since = now() - interval '200 days', stripe_account_id = 'acct_Kpi1',
       charges_enabled = true, payouts_enabled = true
 where id = 'a3100000-0000-4000-a000-000000000002';
insert into public.staff_roles (user_id, role) values
  ('a3100000-0000-4000-a000-000000000004', 'moderator'),
  ('a3100000-0000-4000-a000-000000000005', 'finance');
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('b3100000-0000-4000-a000-000000000001', 'a3100000-0000-4000-a000-000000000002', 'kpi-uno', 'Uno', 1000, 'approved', now()),
  ('b3100000-0000-4000-a000-000000000002', 'a3100000-0000-4000-a000-000000000002', 'kpi-dos', 'Dos', 2000, 'approved', now());

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;
create function pg_temp.fails(stmt text, msg text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'FALLO: %', msg;
end;
$$;

select pg_temp.as_user('a3100000-0000-4000-a000-000000000001');
create temp table antes as select * from public.admin_finance_kpis(1);
create temp table antes_foto as select * from public.admin_catalog_kpis();
create temp table antes_negocio as select * from public.admin_business_kpis(1);
grant select on antes to authenticated;
reset role;

-- Dos ventas pagadas, un pago abandonado y una de las ventas devuelta.
insert into public.orders (id, buyer_id, artifact_id, amount_cents, platform_fee_cents, platform_fee_bps) values
  ('c3100000-0000-4000-a000-000000000001', 'a3100000-0000-4000-a000-000000000003', 'b3100000-0000-4000-a000-000000000001', 1000, 200, 2000),
  ('c3100000-0000-4000-a000-000000000002', 'a3100000-0000-4000-a000-000000000003', 'b3100000-0000-4000-a000-000000000002', 2000, 400, 2000),
  ('c3100000-0000-4000-a000-000000000003', 'a3100000-0000-4000-a000-000000000003', 'b3100000-0000-4000-a000-000000000001', 1000, 200, 2000);
select * from public.stripe_checkout_completed('c3100000-0000-4000-a000-000000000001', 'cs_kpi1', 'pi_kpi1', 1000, 0);
select * from public.stripe_checkout_completed('c3100000-0000-4000-a000-000000000002', 'cs_kpi2', 'pi_kpi2', 2000, 0);
select public.ledger_post_refund_total('c3100000-0000-4000-a000-000000000001', 1000, 'Devolución de prueba');
insert into public.install_reports (user_id, version_id, artifact_id, result)
select 'a3100000-0000-4000-a000-000000000003', v.id, v.artifact_id, 'needs_help'
  from public.artifact_versions v limit 1;

-- ---------- Finanzas: cuadra con el libro ----------
select pg_temp.as_user('a3100000-0000-4000-a000-000000000005');
select pg_temp.check((select d.gross_cents - a.gross_cents = 3000 and d.refunded_cents - a.refunded_cents = 1000
                             and d.net_cents - a.net_cents = 2000 and d.fee_cents - a.fee_cents = 400
                             and d.sales - a.sales = 2 and d.refunded_orders - a.refunded_orders = 1
                             and d.checkouts - a.checkouts = 3 and d.checkouts_paid - a.checkouts_paid = 2
                        from public.admin_finance_kpis(1) d, antes a),
  'ventas, devoluciones, comisión y pagos empezados del mes');
select pg_temp.check((select fee_revenue = kpi from
    (select -coalesce(sum(balance_cents), 0) as fee_revenue from public.admin_ledger_balances() where account = 'fee_revenue' and currency = 'EUR') l,
    (select sum(fee_cents) as kpi from public.admin_finance_kpis(24)) k),
  'la comisión de los indicadores es la del libro');
select pg_temp.check((select count(*) = 6 and min(month) = (max(month) - interval '5 months')::date from public.admin_finance_kpis()),
  'seis meses seguidos aunque no haya ventas');
select pg_temp.fails($$select * from public.admin_business_kpis()$$, 'finanzas no ve los datos del negocio');
select pg_temp.check((select array_agg(queue order by queue) =
    array['adjustments', 'disputes', 'reconciliation', 'refunds', 'stuck_orders'] from public.admin_work_queues()),
  'finanzas solo ve sus colas');
select public.admin_log_kpi_export();

-- ---------- Moderación: sin cifras de dinero ----------
select pg_temp.as_user('a3100000-0000-4000-a000-000000000004');
select pg_temp.fails($$select * from public.admin_finance_kpis()$$, 'moderación no ve las ventas');
select pg_temp.fails($$select public.admin_log_kpi_export()$$, 'moderación no descarga el informe');
select pg_temp.check((select array_agg(queue order by queue) = array['appeals', 'reports', 'review'] from public.admin_work_queues()),
  'moderación solo ve sus colas');
select pg_temp.as_user('a3100000-0000-4000-a000-000000000003');
select pg_temp.fails($$select * from public.admin_work_queues()$$, 'un comprador no ve nada');

-- ---------- Admin ----------
select pg_temp.as_user('a3100000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) = 9 from public.admin_work_queues()), 'el admin ve todas las colas');
reset role;
select set_config('request.jwt.claims',
  '{"sub":"a3100000-0000-4000-a000-000000000001","role":"authenticated","aal":"aal2"}', true);
select pg_temp.check((select total from public.admin_work_queues() where queue = 'review')
    = (select count(*) from public.artifacts where status = 'pending_review')
      + (select count(*) from public.artifact_versions v join public.artifacts a on a.id = v.artifact_id
          where a.status = 'approved' and v.review_status in ('pending', 'quarantined')),
  'la cola de revisión coincide con la base de datos');
select pg_temp.check((select d.buyers - a.buyers = 1 and d.repeat_buyers - a.repeat_buyers = 1
                        from public.admin_catalog_kpis() d, antes_foto a), 'quien compra dos veces repite');
select pg_temp.check((select d.installs_ok = a.installs_ok
                             and d.installs_answered - a.installs_answered = (select least(count(*), 1) from public.artifact_versions)
                        from public.admin_business_kpis(1) d, antes_negocio a),
  'pedir ayuda cuenta como respuesta, no como instalación');
select pg_temp.check((select count(*) = 1 from public.audit_log where action = 'kpis.export'), 'la descarga queda en la auditoría');

rollback;
