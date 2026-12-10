-- V11: periodos contables cerrados (PAY-03, FIN-01).
--
-- · El libro se cierra por meses naturales, en hora de Madrid. Cerrar un mes
--   guarda una foto de sus movimientos y de los saldos al terminar, y desde
--   entonces ningún asiento puede llevar una fecha de ese mes.
-- · Lo que llegue tarde (una devolución de una venta de un mes cerrado) se
--   anota en el mes abierto, como siempre: nunca se reabre un periodo.
-- · Se cierra en orden, solo meses ya terminados, sin ajustes por decidir ni
--   incidencias de conciliación vivas de ese mes o anteriores. Lo hace una
--   persona de finanzas y queda en la auditoría.

create table public.ledger_periods (
  period date primary key check (period = date_trunc('month', period)::date),
  closed_at timestamptz not null default now(),
  closed_by uuid references public.profiles (id) on delete set null,
  entries integer not null check (entries >= 0),
  last_entry_id bigint,
  -- [{account, currency, debit_cents, credit_cents, balance_cents}]: movimientos
  -- del mes y saldo acumulado al cerrarlo.
  totals jsonb not null check (jsonb_typeof(totals) = 'array')
);
alter table public.ledger_periods enable row level security;
revoke all on public.ledger_periods from anon, authenticated;
comment on table public.ledger_periods is 'Meses cerrados del libro contable y su foto de saldos (PAY-03).';

create trigger ledger_periods_append_only before update or delete on public.ledger_periods
  for each row execute function public.ledger_append_only();

-- Mes contable (primer día) de un instante, en hora de Madrid.
create function public.ledger_period_of(at timestamptz) returns date
language sql stable set search_path = '' as $$
  select date_trunc('month', at at time zone 'Europe/Madrid')::date;
$$;

-- Ningún asiento con fecha de un mes cerrado.
create function public.ledger_entry_open_period() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.ledger_periods p where p.period = public.ledger_period_of(new.created_at)) then
    raise exception 'El periodo % está cerrado: anota el asiento en el mes abierto', public.ledger_period_of(new.created_at)
      using errcode = '55000';
  end if;
  return new;
end;
$$;
create trigger ledger_entries_open_period before insert on public.ledger_entries
  for each row execute function public.ledger_entry_open_period();

-- El siguiente mes que se puede cerrar: el que sigue al último cerrado o, si
-- no hay ninguno, el del primer asiento. Null si aún no ha terminado.
create function public.ledger_next_period() returns date
language sql stable security definer set search_path = '' as $$
  select candidate from (
    select coalesce(
             (select (max(period) + interval '1 month')::date from public.ledger_periods),
             (select public.ledger_period_of(min(created_at)) from public.ledger_entries)
           ) as candidate
  ) c
  where candidate is not null and candidate < public.ledger_period_of(now());
$$;

-- Lo que impide cerrar ese mes (vacío si se puede).
create function public.ledger_period_blockers(target date) returns text[]
language sql stable security definer set search_path = '' as $$
  select array_remove(array[
    case when target is distinct from public.ledger_next_period()
      then 'Solo se puede cerrar el siguiente mes terminado, en orden' end,
    case when exists (select 1 from public.ledger_adjustments a
                       where a.approved is null
                         and public.ledger_period_of(a.requested_at) <= target)
      then 'Hay ajustes de ese mes o anteriores pendientes de decidir' end,
    case when exists (select 1 from public.reconciliation_exceptions x
                       where x.status in ('pending', 'open')
                         and public.ledger_period_of(x.first_seen_at) <= target)
      then 'Hay incidencias de conciliación de ese mes o anteriores sin resolver' end,
    case when (select coalesce(sum(l.debit_cents - l.credit_cents), 0)
                 from public.ledger_lines l join public.ledger_entries e on e.id = l.entry_id
                where public.ledger_period_of(e.created_at) <= target) <> 0
      then 'El libro no cuadra hasta ese mes' end
  ], null);
$$;

-- ---------------------------------------------------------------------------
-- Para finanzas (/admin/contabilidad)
-- ---------------------------------------------------------------------------
create function public.admin_ledger_periods()
returns table (period date, closed_at timestamptz, closed_by text, entries integer, totals jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  return query
    select p.period, p.closed_at, u.username, p.entries, p.totals
      from public.ledger_periods p
      left join public.profiles u on u.id = p.closed_by
     order by p.period desc
     limit 36;
end;
$$;

-- El mes que toca cerrar y lo que lo impide.
create function public.admin_next_ledger_period()
returns table (period date, entries integer, blockers text[])
language plpgsql stable security definer set search_path = '' as $$
declare
  target date;
begin
  perform public.require_staff('finance');
  target := public.ledger_next_period();
  if target is null then
    return;
  end if;
  return query
    select target,
           (select count(*)::integer from public.ledger_entries e where public.ledger_period_of(e.created_at) = target),
           public.ledger_period_blockers(target);
end;
$$;

create function public.admin_close_ledger_period(target date) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('finance');
  blockers text[];
  snapshot jsonb;
  counted integer;
  last_id bigint;
begin
  -- Un cierre a la vez: el libro no recibe asientos mientras se hace la foto.
  lock table public.ledger_entries in share mode;
  blockers := public.ledger_period_blockers(target);
  if cardinality(blockers) > 0 then
    raise exception '%', array_to_string(blockers, '. ') using errcode = '22023';
  end if;
  select count(*)::integer, max(e.id) into counted, last_id
    from public.ledger_entries e where public.ledger_period_of(e.created_at) = target;
  select coalesce(jsonb_agg(jsonb_build_object(
           'account', t.account, 'currency', t.currency, 'debit_cents', t.debit, 'credit_cents', t.credit,
           'balance_cents', t.balance) order by t.account, t.currency), '[]'::jsonb)
    into snapshot
    from (select l.account, e.currency,
                 coalesce(sum(l.debit_cents) filter (where public.ledger_period_of(e.created_at) = target), 0)::bigint as debit,
                 coalesce(sum(l.credit_cents) filter (where public.ledger_period_of(e.created_at) = target), 0)::bigint as credit,
                 sum(l.debit_cents - l.credit_cents)::bigint as balance
            from public.ledger_lines l join public.ledger_entries e on e.id = l.entry_id
           where public.ledger_period_of(e.created_at) <= target
           group by l.account, e.currency) t;
  insert into public.ledger_periods (period, closed_by, entries, last_entry_id, totals)
  values (target, me, counted, last_id, snapshot);
  perform public.audit('ledger.period_closed', 'ledger_period', target::text,
                       jsonb_build_object('entries', counted));
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
revoke execute on function
  public.ledger_next_period(),
  public.ledger_period_blockers(date),
  public.admin_ledger_periods(),
  public.admin_next_ledger_period(),
  public.admin_close_ledger_period(date)
  from public, anon, authenticated;
grant execute on function
  public.admin_ledger_periods(),
  public.admin_next_ledger_period(),
  public.admin_close_ledger_period(date)
  to authenticated;
