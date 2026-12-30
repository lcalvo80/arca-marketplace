-- B-03 (auditoría 30/12/2026): una devolución no se paga dos veces.
--
-- Devolver tiene dos pasos: Stripe devuelve el dinero al comprador y Glivik
-- recupera la parte del creador. Si fallaba el segundo, el panel lo daba todo
-- por fallido y, al decidir otra vez, salía otra devolución.
--
-- Ahora cada devolución es una operación guardada ANTES de llamar a Stripe. Su
-- id es la clave de idempotencia y viaja en los metadatos, así que un reintento
-- (también días después) reconoce la que ya existe:
--   sending → recovering → done      (o rejected si Stripe la rechaza)

create type public.refund_operation_status as enum ('sending', 'recovering', 'done', 'rejected');

create table public.refund_operations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  -- Vacío en el reembolso total desde «Pedidos».
  request_id uuid references public.refund_requests (id) on delete restrict,
  amount_cents integer not null check (amount_cents > 0),
  -- Lo máximo que se recupera del creador; vacío, todo lo que quede.
  creator_share_cents integer check (creator_share_cents >= 0),
  status public.refund_operation_status not null default 'sending',
  stripe_refund_id text unique,
  recovered_cents integer check (recovered_cents >= 0),
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status in ('sending', 'rejected') or stripe_refund_id is not null)
);
-- Solo una en curso por solicitud, y una por pedido desde «Pedidos».
create unique index refund_operations_one_per_request on public.refund_operations (request_id)
  where request_id is not null and status in ('sending', 'recovering');
create unique index refund_operations_one_per_order on public.refund_operations (order_id)
  where request_id is null and status in ('sending', 'recovering');
create index refund_operations_order_idx on public.refund_operations (order_id);
create index refund_operations_request_idx on public.refund_operations (request_id);
create index refund_operations_open_idx on public.refund_operations (created_at)
  where status in ('sending', 'recovering');
alter table public.refund_operations enable row level security;
revoke all on public.refund_operations from anon, authenticated;
create trigger refund_operations_updated_at before update on public.refund_operations
  for each row execute function public.set_updated_at();
comment on table public.refund_operations is
  'Devoluciones enviadas a Stripe, paso a paso (SUP-05). Solo las usa el servidor.';

-- Abre la operación o devuelve la que ya está en curso.
create function public.refund_operation_open(target_order uuid, target_request uuid, amount integer, share integer)
returns public.refund_operations
language plpgsql security definer set search_path = '' as $$
declare
  op public.refund_operations;
begin
  perform 1 from public.orders where id = target_order for update;
  if not found then
    raise exception 'Pedido no encontrado' using errcode = 'P0002';
  end if;
  select * into op from public.refund_operations x
   where x.order_id = target_order and x.request_id is not distinct from target_request
     and x.status in ('sending', 'recovering');
  if op.id is null then
    insert into public.refund_operations (order_id, request_id, amount_cents, creator_share_cents)
    values (target_order, target_request, amount, share) returning * into op;
  end if;
  return op;
end;
$$;

-- Stripe ya ha devuelto el dinero: desde aquí no se vuelve a enviar.
create function public.refund_operation_sent(target uuid, refund text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  op public.refund_operations;
begin
  if coalesce(refund, '') = '' then
    raise exception 'Falta el identificador de la devolución' using errcode = '22023';
  end if;
  update public.refund_operations set status = 'recovering', stripe_refund_id = refund
   where id = target and status = 'sending' returning * into op;
  -- El aviso de Stripe puede haber llegado antes: la solicitud ya sale «Devuelta».
  update public.refund_requests set stripe_refund_id = refund
   where id = op.request_id and status in ('approved', 'refunded');
end;
$$;

-- Stripe la ha rechazado: no se ha movido dinero y se puede volver a decidir.
create function public.refund_operation_rejected(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  op public.refund_operations;
begin
  update public.refund_operations set status = 'rejected'
   where id = target and status = 'sending' returning * into op;
  if op.request_id is not null then
    perform public.refund_request_sent(op.request_id, '', false);
  end if;
end;
$$;

-- Recuperada la parte del creador (0 si no había nada): se anota en el libro.
create function public.refund_operation_done(target uuid, cents integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  op public.refund_operations;
begin
  update public.refund_operations set status = 'done', recovered_cents = greatest(coalesce(cents, 0), 0)
   where id = target and status = 'recovering' returning * into op;
  if op.id is not null and op.recovered_cents > 0 then
    perform public.ledger_transfer_reversed(op.order_id, op.recovered_cents, op.stripe_refund_id);
  end if;
end;
$$;

create function public.refund_operation_failed(target uuid) returns void
language sql security definer set search_path = '' as $$
  update public.refund_operations set attempts = attempts + 1
   where id = target and status in ('sending', 'recovering')
$$;

-- Lo que quedó a medias hace más de dos minutos (para la conciliación).
create function public.refund_operations_open()
returns table (id uuid, order_id uuid, request_id uuid, amount_cents integer, creator_share_cents integer,
               status public.refund_operation_status, stripe_refund_id text, payment_intent text)
language sql stable security definer set search_path = '' as $$
  select x.id, x.order_id, x.request_id, x.amount_cents, x.creator_share_cents, x.status,
         x.stripe_refund_id, o.stripe_payment_intent_id
    from public.refund_operations x join public.orders o on o.id = x.order_id
   where x.status in ('sending', 'recovering') and x.updated_at < now() - interval '2 minutes'
   order by x.created_at limit 100
$$;

-- Para el panel de finanzas: devoluciones a medias.
create function public.admin_refund_operations()
returns table (id uuid, order_id uuid, artifact_title text, amount_cents integer, currency public.currency_code,
               status public.refund_operation_status, attempts integer, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  return query
    select x.id, x.order_id, a.title, x.amount_cents, o.currency, x.status, x.attempts, x.created_at
      from public.refund_operations x
      join public.orders o on o.id = x.order_id
      join public.artifacts a on a.id = o.artifact_id
     where x.status in ('sending', 'recovering')
     order by x.created_at limit 100;
end;
$$;

-- Reintentar una: comprueba el permiso y deja constancia.
create function public.admin_refund_operation_retry(target uuid)
returns table (id uuid, order_id uuid, request_id uuid, amount_cents integer, creator_share_cents integer,
               status public.refund_operation_status, stripe_refund_id text, payment_intent text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.require_staff('finance');
  if exists (select 1 from public.refund_operations x where x.id = target and x.status in ('sending', 'recovering')) then
    perform public.audit('refund.retried', 'refund_operation', target::text, '{}'::jsonb);
  end if;
  return query
    select x.id, x.order_id, x.request_id, x.amount_cents, x.creator_share_cents, x.status,
           x.stripe_refund_id, o.stripe_payment_intent_id
      from public.refund_operations x join public.orders o on o.id = x.order_id
     where x.id = target and x.status in ('sending', 'recovering');
end;
$$;

revoke execute on function
  public.refund_operation_open(uuid, uuid, integer, integer), public.refund_operation_sent(uuid, text),
  public.refund_operation_rejected(uuid), public.refund_operation_done(uuid, integer),
  public.refund_operation_failed(uuid), public.refund_operations_open(),
  public.admin_refund_operations(), public.admin_refund_operation_retry(uuid)
  from public, anon, authenticated;
grant execute on function
  public.refund_operation_open(uuid, uuid, integer, integer), public.refund_operation_sent(uuid, text),
  public.refund_operation_rejected(uuid), public.refund_operation_done(uuid, integer),
  public.refund_operation_failed(uuid), public.refund_operations_open()
  to service_role;
grant execute on function public.admin_refund_operations(), public.admin_refund_operation_retry(uuid)
  to authenticated;

-- ---------------------------------------------------------------------------
-- B-07 · Precio mínimo de 2 €: por debajo de 1,66 € la comisión no cubre lo que
-- cobra Stripe. Solo al poner o cambiar el precio; lo ya publicado no se toca.
-- ---------------------------------------------------------------------------
create function public.artifacts_min_price() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated' and new.price_cents between 1 and 199
     and (tg_op = 'INSERT' or new.price_cents is distinct from old.price_cents) then
    raise exception 'El precio mínimo es 2 €' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger artifacts_min_price before insert or update of price_cents on public.artifacts
  for each row execute function public.artifacts_min_price();
