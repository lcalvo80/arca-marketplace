-- PAY-05: conciliación diaria con Stripe (y resto de ORD-04: pagos atascados).
--
-- · Una tarea diaria compara lo que dice Stripe (cargos, reembolsos,
--   transferencias al creador, disputas y transferencias a tu banco) con los
--   pedidos y el libro contable. Cada diferencia es una incidencia: nada se
--   ajusta en silencio y el libro no se toca.
-- · Una incidencia reciente (menos de 24 h) queda «en espera»: puede ser un
--   aviso de Stripe que aún no ha llegado. Si sigue al día siguiente, se abre.
-- · Si al volver a ejecutar la diferencia ya no está, se marca «resuelta» sola.
-- · Cerrar a mano exige evidencia escrita y queda en la auditoría.
-- · Ejecutarla dos veces no duplica: cada incidencia tiene una clave única.

create type public.reconciliation_status as enum ('pending', 'open', 'resolved', 'closed');

create table public.reconciliation_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  window_start timestamptz not null,
  checked integer not null default 0 check (checked >= 0),
  recovered integer not null default 0 check (recovered >= 0),
  found integer not null default 0 check (found >= 0),
  error text check (char_length(error) <= 500)
);
create index reconciliation_runs_started_idx on public.reconciliation_runs (started_at desc);

create table public.reconciliation_exceptions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (char_length(key) between 3 and 300),
  kind text not null check (kind in (
    'missed_webhook', 'unconfirmed_payment', 'charge_without_order', 'order_without_charge',
    'amount_mismatch', 'currency_mismatch', 'missing_sale', 'refund_mismatch',
    'transfer_mismatch', 'missing_dispute', 'payout_failed')),
  order_id uuid references public.orders (id) on delete restrict,
  provider_ref text not null check (char_length(provider_ref) between 3 and 200),
  expected_cents bigint,
  actual_cents bigint,
  detail text not null default '' check (char_length(detail) <= 500),
  status public.reconciliation_status not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_run_id uuid references public.reconciliation_runs (id) on delete set null,
  assigned_to uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  closed_by uuid references public.profiles (id) on delete set null,
  resolution text check (char_length(resolution) <= 1000),
  check ((status in ('resolved', 'closed')) = (resolved_at is not null)),
  check (status <> 'closed' or (closed_by is not null and char_length(resolution) >= 10))
);
create index reconciliation_exceptions_status_idx on public.reconciliation_exceptions (status, first_seen_at);
create index reconciliation_exceptions_ref_idx on public.reconciliation_exceptions (provider_ref);

alter table public.reconciliation_runs enable row level security;
alter table public.reconciliation_exceptions enable row level security;
revoke all on public.reconciliation_runs, public.reconciliation_exceptions from anon, authenticated;
comment on table public.reconciliation_exceptions is
  'Diferencias entre Stripe, pedidos y libro contable (PAY-05). Se cierran con evidencia, nunca editando saldos.';

-- ---------------------------------------------------------------------------
-- Para la tarea diaria (solo el servidor)
-- ---------------------------------------------------------------------------
create function public.reconciliation_start(since timestamptz) returns uuid
language sql security definer set search_path = '' as $$
  insert into public.reconciliation_runs (window_start) values (since) returning id
$$;

-- Pedidos con el pago a medias desde hace más de una hora: la tarea pregunta
-- a Stripe en qué quedó la sesión (por si se perdió el aviso).
create function public.reconciliation_stuck_orders(max_count integer default 100)
returns table (id uuid, status public.order_status, session_id text, status_changed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.id, o.status, o.stripe_checkout_session_id, o.status_changed_at
    from public.orders o
   where o.status in ('pending', 'requires_action', 'processing')
     and o.status_changed_at < now() - interval '1 hour'
     and o.amount_cents > 0
   order by o.status_changed_at
   limit least(greatest(coalesce(max_count, 100), 1), 500)
$$;

-- Pagos que hay que revisar además de los cargos recientes de Stripe: pedidos
-- cobrados en la ventana y los de incidencias aún abiertas.
create function public.reconciliation_refs(since timestamptz) returns setof text
language sql stable security definer set search_path = '' as $$
  select o.stripe_payment_intent_id from public.orders o
   where o.stripe_payment_intent_id is not null
     and o.status in ('paid', 'refund_pending', 'refunded', 'disputed')
     and o.status_changed_at >= since
  union
  select e.provider_ref from public.reconciliation_exceptions e
   where e.status in ('pending', 'open') and e.provider_ref like 'pi\_%'
$$;

-- Lo que dicen el pedido y el libro de cada pago.
create function public.reconciliation_orders(refs text[])
returns table (
  order_id uuid, payment_intent text, status public.order_status, amount_cents integer,
  currency public.currency_code, refunded_cents integer, status_changed_at timestamptz,
  ledger_sale_cents bigint, ledger_refund_cents bigint, ledger_transfer_cents bigint,
  ledger_disputes text[]
)
language sql stable security definer set search_path = '' as $$
  select o.id, o.stripe_payment_intent_id, o.status, o.amount_cents, o.currency, o.refunded_cents,
         o.status_changed_at,
         coalesce(sum(l.debit_cents) filter (where e.kind = 'sale' and l.account = 'stripe_balance'), 0)::bigint,
         coalesce(sum(l.credit_cents) filter (where e.kind = 'refund' and l.account = 'stripe_balance'), 0)::bigint,
         (coalesce(sum(l.debit_cents) filter (where e.kind = 'transfer' and l.account = 'creator_payable'), 0)
          - coalesce(sum(l.credit_cents) filter (where e.kind = 'transfer_reversal' and l.account = 'creator_payable'), 0))::bigint,
         coalesce(array_agg(distinct e.provider_ref) filter (where e.kind = 'dispute_opened'), '{}')
    from public.orders o
    left join public.ledger_entries e on e.order_id = o.id
    left join public.ledger_lines l on l.entry_id = e.id
   where o.stripe_payment_intent_id = any (refs)
   group by o.id
$$;

-- Guarda lo encontrado. `findings` es un array JSON de
-- {key, kind, order_id?, ref, expected?, actual?, detail?, young?, resolution?}.
-- `checked_refs` son las referencias revisadas: lo que estaba abierto para ellas y
-- ya no aparece queda resuelto. Devuelve cuántas siguen en espera o abiertas.
create function public.reconciliation_finish(
  run uuid, findings jsonb, checked_refs text[], recovered_count integer default 0, failure text default null
) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  f jsonb;
  keys text[] := '{}';
  remaining integer;
begin
  for f in select * from jsonb_array_elements(coalesce(findings, '[]'::jsonb)) loop
    keys := keys || (f ->> 'key');
    if f ? 'resolution' then
      -- Algo que la propia tarea ya arregló (p. ej., un aviso perdido): queda constancia.
      insert into public.reconciliation_exceptions
        (key, kind, order_id, provider_ref, expected_cents, actual_cents, detail, status, last_run_id,
         resolved_at, resolution)
      values (f ->> 'key', f ->> 'kind', (f ->> 'order_id')::uuid, f ->> 'ref', (f ->> 'expected')::bigint,
              (f ->> 'actual')::bigint, coalesce(f ->> 'detail', ''), 'resolved', run, now(), f ->> 'resolution')
      on conflict (key) do update set last_seen_at = now(), last_run_id = run;
      continue;
    end if;
    insert into public.reconciliation_exceptions
      (key, kind, order_id, provider_ref, expected_cents, actual_cents, detail, status, last_run_id)
    values (f ->> 'key', f ->> 'kind', (f ->> 'order_id')::uuid, f ->> 'ref', (f ->> 'expected')::bigint,
            (f ->> 'actual')::bigint, coalesce(f ->> 'detail', ''),
            (case when coalesce((f ->> 'young')::boolean, false) then 'pending' else 'open' end)::public.reconciliation_status,
            run)
    on conflict (key) do update set
      last_seen_at = now(), last_run_id = run,
      expected_cents = excluded.expected_cents, actual_cents = excluded.actual_cents, detail = excluded.detail,
      -- Una cerrada con evidencia sigue cerrada; una resuelta que vuelve, se reabre.
      status = case
        when public.reconciliation_exceptions.status = 'closed' then 'closed'::public.reconciliation_status
        when excluded.status = 'pending' and public.reconciliation_exceptions.status <> 'open' then 'pending'
        else 'open' end,
      resolved_at = case when public.reconciliation_exceptions.status = 'closed'
                         then public.reconciliation_exceptions.resolved_at end,
      resolution = case when public.reconciliation_exceptions.status = 'closed'
                        then public.reconciliation_exceptions.resolution end;
  end loop;

  update public.reconciliation_exceptions
     set status = 'resolved', resolved_at = now(), last_run_id = run,
         resolution = 'La diferencia ya no aparece al volver a conciliar.'
   where status in ('pending', 'open')
     and provider_ref = any (coalesce(checked_refs, '{}'))
     and not (key = any (keys));

  update public.reconciliation_runs
     set finished_at = now(), checked = coalesce(array_length(checked_refs, 1), 0),
         recovered = greatest(coalesce(recovered_count, 0), 0),
         found = jsonb_array_length(coalesce(findings, '[]'::jsonb)),
         error = left(failure, 500)
   where id = run;

  select count(*) into remaining from public.reconciliation_exceptions where status in ('pending', 'open');
  return remaining;
end;
$$;

-- ---------------------------------------------------------------------------
-- Para finanzas (/admin/contabilidad)
-- ---------------------------------------------------------------------------
create function public.admin_reconciliation(only_active boolean default true)
returns table (
  id uuid, kind text, status public.reconciliation_status, order_id uuid, provider_ref text,
  expected_cents bigint, actual_cents bigint, detail text, first_seen_at timestamptz,
  last_seen_at timestamptz, assigned_to text, assigned_to_me boolean, resolved_at timestamptz,
  closed_by text, resolution text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  return query
    select e.id, e.kind, e.status, e.order_id, e.provider_ref, e.expected_cents, e.actual_cents, e.detail,
           e.first_seen_at, e.last_seen_at, a.username, e.assigned_to = (select auth.uid()),
           e.resolved_at, c.username, e.resolution
      from public.reconciliation_exceptions e
      left join public.profiles a on a.id = e.assigned_to
      left join public.profiles c on c.id = e.closed_by
     where not only_active or e.status in ('pending', 'open')
     order by e.status = 'open' desc, e.status = 'pending' desc, e.first_seen_at desc
     limit 500;
end;
$$;

create function public.admin_reconciliation_runs(max_count integer default 5)
returns table (id uuid, started_at timestamptz, finished_at timestamptz, window_start timestamptz,
               checked integer, recovered integer, found_count integer, error text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  return query
    select r.id, r.started_at, r.finished_at, r.window_start, r.checked, r.recovered, r.found, r.error
      from public.reconciliation_runs r
     order by r.started_at desc
     limit least(greatest(coalesce(max_count, 5), 1), 50);
end;
$$;

-- Quedarse una incidencia (queda asignada a quien la revisa).
create function public.admin_assign_reconciliation(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('finance');
begin
  update public.reconciliation_exceptions set assigned_to = me
   where id = target and status in ('pending', 'open');
  if not found then
    raise exception 'La incidencia no existe o ya está cerrada' using errcode = 'P0002';
  end if;
  perform public.audit('reconciliation.assigned', 'reconciliation_exception', target::text, '{}'::jsonb);
end;
$$;

-- Cerrar con evidencia (qué se comprobó y por qué no hace falta más). No
-- cambia ningún saldo: si había que corregir dinero, va por un ajuste.
create function public.admin_close_reconciliation(target uuid, evidence text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('finance');
begin
  if char_length(btrim(coalesce(evidence, ''))) < 10 then
    raise exception 'Explica la evidencia (al menos 10 caracteres)' using errcode = '22023';
  end if;
  update public.reconciliation_exceptions
     set status = 'closed', closed_by = me, resolved_at = now(), resolution = left(btrim(evidence), 1000),
         assigned_to = coalesce(assigned_to, me)
   where id = target and status in ('pending', 'open');
  if not found then
    raise exception 'La incidencia no existe o ya está cerrada' using errcode = 'P0002';
  end if;
  perform public.audit('reconciliation.closed', 'reconciliation_exception', target::text,
                       jsonb_build_object('evidence', left(btrim(evidence), 200)));
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
revoke execute on function
  public.reconciliation_start(timestamptz),
  public.reconciliation_stuck_orders(integer),
  public.reconciliation_refs(timestamptz),
  public.reconciliation_orders(text[]),
  public.reconciliation_finish(uuid, jsonb, text[], integer, text),
  public.admin_reconciliation(boolean),
  public.admin_reconciliation_runs(integer),
  public.admin_assign_reconciliation(uuid),
  public.admin_close_reconciliation(uuid, text)
  from public, anon, authenticated;
grant execute on function
  public.reconciliation_start(timestamptz),
  public.reconciliation_stuck_orders(integer),
  public.reconciliation_refs(timestamptz),
  public.reconciliation_orders(text[]),
  public.reconciliation_finish(uuid, jsonb, text[], integer, text)
  to service_role;
grant execute on function
  public.admin_reconciliation(boolean),
  public.admin_reconciliation_runs(integer),
  public.admin_assign_reconciliation(uuid),
  public.admin_close_reconciliation(uuid, text)
  to authenticated;
