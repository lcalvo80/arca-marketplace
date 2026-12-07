-- Fase 5: pagos con Stripe Connect.
--
-- Todo lo que escribe pedidos, accesos y datos de cobro se hace con estas
-- funciones, que solo puede llamar el servidor con la clave secreta
-- (service_role): el webhook de Stripe y las acciones de compra y de cobros.
-- Ningún usuario puede llamarlas desde el navegador.

-- ---------------------------------------------------------------------------
-- Eventos de Stripe ya procesados (idempotencia del webhook).
-- ---------------------------------------------------------------------------
create table public.stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz not null default now()
);
alter table public.stripe_events enable row level security;
revoke all on public.stripe_events from anon, authenticated;
comment on table public.stripe_events is 'Eventos del webhook de Stripe ya procesados. Solo el servidor.';

-- Comisión aplicada a cada pedido (puntos básicos), para recalcularla sobre el
-- importe sin IVA cuando Stripe confirma el pago. Ver ADR 0005.
alter table public.orders
  add column platform_fee_bps integer not null default 0 check (platform_fee_bps between 0 and 10000);

-- ---------------------------------------------------------------------------
-- Comisión que se aplica a un creador, en puntos básicos.
-- Prioridad: comisión propia > Creador Fundador dentro de su periodo > general.
-- ---------------------------------------------------------------------------
create function public.creator_fee_bps(creator uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce(
    p.custom_fee_bps,
    case when p.is_founding_creator and p.creator_since is not null
              and now() < p.creator_since + make_interval(days => s.founding_period_days)
         then s.founding_fee_bps end,
    s.default_fee_bps)
    from public.profiles p cross join public.platform_settings s
   where p.id = creator and s.id
$$;

-- ---------------------------------------------------------------------------
-- Crea el pedido pendiente antes de abrir Stripe Checkout.
-- ---------------------------------------------------------------------------
create function public.create_checkout_order(buyer uuid, target uuid, waiver_accepted boolean)
returns table (
  order_id uuid, amount_cents integer, currency public.currency_code, fee_cents integer,
  destination text, title text, tagline text, slug text
)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  a public.artifacts;
  c public.profiles;
  bps integer;
  fee integer;
  o public.orders;
begin
  if not coalesce(waiver_accepted, false) then
    raise exception 'Acepta el acceso inmediato al contenido digital para continuar' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = buyer) then
    raise exception 'Usuario no encontrado' using errcode = 'P0002';
  end if;
  select * into a from public.artifacts where id = target;
  if a.id is null or a.status <> 'approved' then
    raise exception 'El artefacto no está a la venta' using errcode = 'P0002';
  end if;
  if a.price_cents = 0 then
    raise exception 'Este artefacto es gratis: consíguelo sin pagar' using errcode = '22023';
  end if;
  if a.creator_id = buyer then
    raise exception 'No puedes comprar tu propio artefacto' using errcode = '22023';
  end if;
  if exists (select 1 from public.entitlements e where e.buyer_id = buyer and e.artifact_id = target) then
    raise exception 'Ya tienes este artefacto' using errcode = '23505';
  end if;
  select * into c from public.profiles where id = a.creator_id;
  if c.stripe_account_id is null or not c.charges_enabled then
    raise exception 'El creador aún no puede recibir pagos' using errcode = '22023';
  end if;

  bps := public.creator_fee_bps(c.id);
  -- Provisional (sobre el precio con IVA): es la que se envía a Stripe al cobrar.
  fee := floor(a.price_cents::bigint * bps / 10000)::integer;
  insert into public.orders (buyer_id, artifact_id, amount_cents, platform_fee_cents, platform_fee_bps,
                             currency, withdrawal_waiver_accepted_at)
  values (buyer, target, a.price_cents, fee, bps, a.currency, now())
  returning * into o;

  return query select o.id, o.amount_cents, o.currency, o.platform_fee_cents,
                      c.stripe_account_id, a.title, a.tagline, a.slug;
end;
$$;

-- ---------------------------------------------------------------------------
-- Webhook: pago completado. Idempotente: un pedido ya pagado no cambia.
--
-- Al crear el pago, Stripe transfiere al creador el precio menos la comisión
-- provisional. Aquí se fija la comisión definitiva sobre el importe sin IVA y
-- se devuelve cuánto hay que recuperar de esa transferencia (el IVA, que
-- ingresa la plataforma, más el ajuste de comisión). Ver ADR 0005.
-- ---------------------------------------------------------------------------
create function public.stripe_checkout_completed(
  target uuid, session_id text, payment_intent text, amount_total integer, tax integer
) returns table (newly_paid boolean, transfer_reversal_cents integer)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  o public.orders;
  charged integer;
  vat integer;
  final_fee integer;
begin
  select * into o from public.orders where id = target for update;
  if o.id is null then
    raise exception 'Pedido no encontrado' using errcode = 'P0002';
  end if;
  if o.status in ('paid', 'refunded') then
    -- Ya procesado: se repite el ajuste calculado entonces (el webhook comprueba
    -- en Stripe si ya se hizo, así que reintentar es seguro).
    return query select false, public.order_transfer_reversal(o);
    return;
  end if;

  charged := coalesce(amount_total, o.amount_cents);
  vat := least(greatest(coalesce(tax, 0), 0), charged);
  final_fee := floor((charged - vat)::bigint * o.platform_fee_bps / 10000)::integer;

  update public.orders
     set status = 'paid', stripe_checkout_session_id = session_id,
         stripe_payment_intent_id = payment_intent, tax_cents = vat,
         platform_fee_cents = least(final_fee, amount_cents)
   where id = target
  returning * into o;
  insert into public.entitlements (buyer_id, artifact_id, order_id)
  values (o.buyer_id, o.artifact_id, o.id)
  on conflict (buyer_id, artifact_id) do update set order_id = excluded.order_id;
  update public.artifacts set sales_count = sales_count + 1 where id = o.artifact_id;

  perform public.audit('order.paid', 'order', target::text,
                       jsonb_build_object('amount_total', charged, 'expected', o.amount_cents,
                                          'amount_mismatch', charged <> o.amount_cents));
  return query select true, public.order_transfer_reversal(o);
end;
$$;

-- Lo que hay que recuperar de la transferencia al creador de un pedido pagado:
-- transferido (precio − comisión provisional) − neto del creador (precio − IVA − comisión final).
create function public.order_transfer_reversal(o public.orders) returns integer
language sql immutable set search_path = '' as $$
  select greatest(
    (o.amount_cents - floor(o.amount_cents::bigint * o.platform_fee_bps / 10000)::integer)
    - (o.amount_cents - o.tax_cents - o.platform_fee_cents),
    0)
$$;

-- Webhook: la sesión de pago caducó sin pagar.
create function public.stripe_checkout_expired(target uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'failed' where id = target and status = 'pending';
  return found;
end;
$$;

-- ---------------------------------------------------------------------------
-- Webhook: reembolso. Si es total, se retira el acceso y la venta.
-- ---------------------------------------------------------------------------
create function public.stripe_charge_refunded(payment_intent text, fully boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
begin
  select * into o from public.orders where stripe_payment_intent_id = payment_intent for update;
  if o.id is null then
    raise exception 'Pedido no encontrado para ese pago' using errcode = 'P0002';
  end if;
  if not fully then
    perform public.audit('order.partial_refund', 'order', o.id::text, '{}'::jsonb);
    return false;
  end if;
  if o.status <> 'paid' then
    return false;
  end if;
  update public.orders set status = 'refunded' where id = o.id;
  delete from public.entitlements where buyer_id = o.buyer_id and artifact_id = o.artifact_id and order_id = o.id;
  update public.artifacts set sales_count = greatest(sales_count - 1, 0) where id = o.artifact_id;
  perform public.audit('order.refunded', 'order', o.id::text, '{}'::jsonb);
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cuentas de cobro de los creadores (Stripe Connect Express).
-- ---------------------------------------------------------------------------
create function public.set_stripe_account(creator uuid, account text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if account !~ '^acct_[A-Za-z0-9]+$' then
    raise exception 'Cuenta de Stripe no válida' using errcode = '22023';
  end if;
  update public.profiles set stripe_account_id = account
   where id = creator and role in ('creator', 'admin') and stripe_account_id is null;
  if not found then
    raise exception 'El usuario no es creador o ya tiene cuenta de cobros' using errcode = '22023';
  end if;
end;
$$;

create function public.stripe_account_updated(account text, charges boolean, payouts boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set charges_enabled = charges, payouts_enabled = payouts
   where stripe_account_id = account;
  return found;
end;
$$;

create function public.stripe_payout_failed(account text, payout text, reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  creator uuid;
begin
  select id into creator from public.profiles where stripe_account_id = account;
  perform public.audit('payout.failed', 'profile', creator::text,
                       jsonb_build_object('account', account, 'payout', payout, 'reason', reason));
end;
$$;

-- Estado de cobros del creador que pregunta (para su panel). Sin datos de Stripe.
create function public.my_payout_status()
returns table (has_account boolean, charges_enabled boolean, payouts_enabled boolean, fee_bps integer)
language sql stable security definer set search_path = '' as $$
  select p.stripe_account_id is not null, p.charges_enabled, p.payouts_enabled, public.creator_fee_bps(p.id)
    from public.profiles p where p.id = (select auth.uid())
$$;

-- ¿Puede este artefacto venderse ya? (público: no revela datos de cobro)
create function public.artifact_purchasable(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.artifacts a join public.profiles p on p.id = a.creator_id
     where a.id = target and a.status = 'approved' and a.price_cents > 0
       and p.stripe_account_id is not null and p.charges_enabled
  )
$$;

-- ---------------------------------------------------------------------------
-- Permisos: las funciones de pago solo para el servidor.
-- ---------------------------------------------------------------------------
revoke execute on function
  public.creator_fee_bps(uuid),
  public.create_checkout_order(uuid, uuid, boolean),
  public.stripe_checkout_completed(uuid, text, text, integer, integer),
  public.order_transfer_reversal(public.orders),
  public.stripe_checkout_expired(uuid),
  public.stripe_charge_refunded(text, boolean),
  public.set_stripe_account(uuid, text),
  public.stripe_account_updated(text, boolean, boolean),
  public.stripe_payout_failed(text, text, text)
  from public, anon, authenticated;
grant execute on function
  public.creator_fee_bps(uuid),
  public.create_checkout_order(uuid, uuid, boolean),
  public.stripe_checkout_completed(uuid, text, text, integer, integer),
  public.stripe_checkout_expired(uuid),
  public.stripe_charge_refunded(text, boolean),
  public.set_stripe_account(uuid, text),
  public.stripe_account_updated(text, boolean, boolean),
  public.stripe_payout_failed(text, text, text)
  to service_role;
grant all on public.stripe_events to service_role;

revoke execute on function public.my_payout_status() from public, anon;
grant execute on function public.my_payout_status() to authenticated;
grant execute on function public.artifact_purchasable(uuid) to anon, authenticated;

create index orders_payment_intent_idx on public.orders (stripe_payment_intent_id)
  where stripe_payment_intent_id is not null;
