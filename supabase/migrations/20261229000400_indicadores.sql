-- GTM-04 y ADM-01: colas de trabajo e indicadores del negocio.
--
-- · Todo se calcula al consultarlo desde la fuente que manda: el dinero, del
--   libro contable; lo demás, de sus tablas. No hay contadores aparte que
--   puedan descuadrarse.
-- · Cada rol ve lo suyo: moderación no recibe ninguna cifra de dinero.
-- · Los meses son naturales, en hora de Madrid, como el cierre contable.
-- · Las ratios se entregan con su numerador y su denominador.

-- Colas abiertas de las áreas de quien consulta: cuántas hay, cuántas van
-- fuera de plazo (o son urgentes) y desde cuándo espera la más antigua.
create function public.admin_work_queues()
returns table (queue text, total bigint, late bigint, oldest timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  moderation boolean := public.has_staff('moderator');
  support boolean := public.has_staff('support');
  finance boolean := public.has_staff('finance');
begin
  if not (moderation or support or finance) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501';
  end if;
  if moderation then
    return query
      select 'review'::text, count(*), 0::bigint, min(x.at) from (
        select a.updated_at as at from public.artifacts a where a.status = 'pending_review'
        union all
        select v.created_at from public.artifact_versions v join public.artifacts a on a.id = v.artifact_id
         where a.status = 'approved' and v.review_status in ('pending', 'quarantined')
      ) x;
    return query
      select 'reports'::text, count(*), count(*) filter (where r.urgent), min(r.created_at)
        from public.reports r where r.status in ('open', 'reviewing');
    return query
      select 'appeals'::text, count(*), count(*) filter (where p.due_at < now()), min(p.created_at)
        from public.report_appeals p where p.status = 'open';
  end if;
  if support then
    return query
      select 'tickets'::text, count(*),
             count(*) filter (where t.status = 'open' and t.due_at < now()), min(t.created_at)
        from public.tickets t where t.status not in ('resolved', 'closed');
  end if;
  if support or finance then
    return query
      select 'refunds'::text, count(*), count(*) filter (where r.due_at < now()), min(r.created_at)
        from public.refund_requests r where r.status in ('open', 'correcting', 'approved', 'failed');
  end if;
  if finance then
    return query
      select 'disputes'::text, count(*), count(*) filter (where d.due_by < now() + interval '3 days'), min(d.created_at)
        from public.dispute_cases d where d.status in ('open', 'draft', 'draft_failed');
    return query
      select 'reconciliation'::text, count(*), count(*) filter (where e.status = 'open'), min(e.first_seen_at)
        from public.reconciliation_exceptions e where e.status in ('pending', 'open');
    return query
      select 'adjustments'::text, count(*), 0::bigint, min(j.requested_at)
        from public.ledger_adjustments j where j.approved is null;
    return query
      select 'stuck_orders'::text, count(*), count(*), min(o.status_changed_at)
        from public.orders o
       where o.status in ('pending', 'requires_action', 'processing') and o.amount_cents > 0
         and o.status_changed_at < now() - interval '1 hour';
  end if;
end;
$$;

-- Dinero por mes, del libro contable (solo finanzas y admin). Una disputa
-- perdida cuenta como venta deshecha, igual que una devolución.
create function public.admin_finance_kpis(month_count integer default 6)
returns table (
  month date, gross_cents bigint, refunded_cents bigint, lost_disputes_cents bigint, net_cents bigint,
  vat_cents bigint, fee_cents bigint, sales bigint, refunded_orders bigint, disputes bigint,
  checkouts bigint, checkouts_paid bigint, period_closed boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare
  n integer := least(greatest(coalesce(month_count, 6), 1), 24);
  this_month date := public.ledger_period_of(now());
begin
  perform public.require_staff('finance');
  return query
    with months as (
      select (this_month - make_interval(months => g))::date as m from generate_series(0, n - 1) g
    ), money as (
      select public.ledger_period_of(e.created_at) as m,
             coalesce(sum(l.debit_cents) filter (where e.kind = 'sale' and l.account = 'stripe_balance'), 0)::bigint as gross,
             coalesce(sum(l.credit_cents) filter (where e.kind = 'refund' and l.account = 'stripe_balance'), 0)::bigint as refunded,
             coalesce(sum(l.credit_cents) filter (where e.kind = 'dispute_lost' and l.account = 'dispute_hold'), 0)::bigint as lost,
             coalesce(sum(l.credit_cents - l.debit_cents) filter (where l.account = 'vat_payable'), 0)::bigint as vat,
             coalesce(sum(l.credit_cents - l.debit_cents) filter (where l.account = 'fee_revenue'), 0)::bigint as fee,
             count(distinct e.id) filter (where e.kind = 'sale') as sold,
             count(distinct e.order_id) filter (where e.kind = 'refund') as refunds,
             count(distinct e.id) filter (where e.kind = 'dispute_opened') as opened
        from public.ledger_entries e join public.ledger_lines l on l.entry_id = e.id
       where e.currency = 'EUR'
         and e.created_at >= (this_month - make_interval(months => n - 1)) at time zone 'Europe/Madrid'
       group by 1
    ), started as (
      -- Pagos empezados ese mes y cuántos de ellos acabaron en venta.
      select public.ledger_period_of(o.created_at) as m, count(*) as total,
             count(*) filter (where exists (select 1 from public.ledger_entries s
                                             where s.order_id = o.id and s.kind = 'sale')) as paid
        from public.orders o
       where o.amount_cents > 0
         and o.created_at >= (this_month - make_interval(months => n - 1)) at time zone 'Europe/Madrid'
       group by 1
    )
    select months.m, coalesce(money.gross, 0), coalesce(money.refunded, 0), coalesce(money.lost, 0),
           coalesce(money.gross - money.refunded - money.lost, 0),
           coalesce(money.vat, 0), coalesce(money.fee, 0), coalesce(money.sold, 0), coalesce(money.refunds, 0),
           coalesce(money.opened, 0), coalesce(started.total, 0), coalesce(started.paid, 0),
           exists (select 1 from public.ledger_periods p where p.period = months.m)
      from months
      left join money on money.m = months.m
      left join started on started.m = months.m
     order by months.m desc;
end;
$$;

-- Negocio por mes, sin importes (solo admin).
create function public.admin_business_kpis(month_count integer default 6)
returns table (
  month date, signups bigint, published bigint, free_claims bigint, installs_ok bigint, installs_answered bigint,
  downloads bigint, tickets bigint
)
language plpgsql stable security definer set search_path = '' as $$
declare
  n integer := least(greatest(coalesce(month_count, 6), 1), 24);
  this_month date := public.ledger_period_of(now());
  since timestamptz := (this_month - make_interval(months => n - 1)) at time zone 'Europe/Madrid';
begin
  perform public.require_admin();
  return query
    with months as (
      select (this_month - make_interval(months => g))::date as m from generate_series(0, n - 1) g
    ), events as (
      select public.ledger_period_of(p.created_at) as m, 'signup' as what from public.profiles p where p.created_at >= since
      union all
      select public.ledger_period_of(a.published_at), 'published' from public.artifacts a
       where a.published_at >= since and a.status = 'approved'
      union all
      select public.ledger_period_of(e.granted_at), 'claim' from public.entitlements e
       where e.granted_at >= since and e.order_id is null
      union all
      -- Lo que declaró cada persona de cada versión: su última respuesta.
      select public.ledger_period_of(i.updated_at), i.result::text from public.install_reports i where i.updated_at >= since
      union all
      select public.ledger_period_of(d.created_at), 'download' from public.downloads d where d.created_at >= since
      union all
      select public.ledger_period_of(t.created_at), 'ticket' from public.tickets t where t.created_at >= since
    )
    select months.m,
           count(*) filter (where x.what = 'signup'),
           count(*) filter (where x.what = 'published'),
           count(*) filter (where x.what = 'claim'),
           count(*) filter (where x.what = 'installed'),
           count(*) filter (where x.what in ('installed', 'needs_help')),
           count(*) filter (where x.what = 'download'),
           count(*) filter (where x.what = 'ticket')
      from months left join events x on x.m = months.m
     group by months.m
     order by months.m desc;
end;
$$;

-- Foto de ahora: catálogo, creadores y compradores que repiten (solo admin).
create function public.admin_catalog_kpis()
returns table (active_products bigint, active_free_products bigint, active_categories bigint, active_creators bigint,
               buyers bigint, repeat_buyers bigint, waitlist bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    with live as (
      select a.creator_id, a.category_id, a.price_cents from public.artifacts a
       where a.status = 'approved' and public.seller_active(a.creator_id)
         and exists (select 1 from public.artifact_versions v where v.artifact_id = a.id and v.is_current)
    ), paying as (
      select o.buyer_id, count(*) as bought from public.orders o
       where o.amount_cents > 0
         and exists (select 1 from public.ledger_entries e where e.order_id = o.id and e.kind = 'sale')
       group by o.buyer_id
    )
    select (select count(*) from live), (select count(*) from live where price_cents = 0),
           (select count(distinct category_id) from live), (select count(distinct creator_id) from live),
           (select count(*) from paying), (select count(*) from paying where bought > 1),
           (select count(*) from public.waitlist);
end;
$$;

-- El informe descargado queda en la auditoría (ADM-01).
create function public.admin_log_kpi_export() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  perform public.audit('kpis.export', 'report', 'indicadores', '{}'::jsonb);
end;
$$;

revoke execute on function public.admin_work_queues(), public.admin_finance_kpis(integer),
  public.admin_business_kpis(integer), public.admin_catalog_kpis(), public.admin_log_kpi_export()
  from public, anon, authenticated;
grant execute on function public.admin_work_queues(), public.admin_finance_kpis(integer),
  public.admin_business_kpis(integer), public.admin_catalog_kpis(), public.admin_log_kpi_export()
  to authenticated;
