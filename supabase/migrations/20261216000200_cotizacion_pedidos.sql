-- V10: cotización, consentimiento y estados de pedido (ORD-01, ORD-02, ORD-04).
--
-- · El servidor calcula una cotización con el precio congelado 15 minutos
--   (versión, licencia, vendedor, país y comisión). La página de compra la
--   muestra y el pedido solo se crea a partir de ella: lo que envía el navegador
--   no cambia el precio.
-- · Una cotización crea como mucho un pedido. Si se pulsa dos veces, se
--   devuelve el mismo pedido y la misma sesión de pago (no hay doble cargo).
-- · Si la cotización caduca o el precio cambia, hay que confirmar el nuevo.
-- · El pedido guarda qué versión de los términos y de la política de
--   reembolsos se aceptó, y cuándo (además del consentimiento de acceso
--   inmediato, que ya se guardaba).
-- · Mientras haya un pago en curso o ya pagado, no se abre otro.

-- ---------------------------------------------------------------------------
-- Cotizaciones (solo el servidor las lee y escribe)
-- ---------------------------------------------------------------------------
create table public.checkout_quotes (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  version_id uuid references public.artifact_versions (id) on delete set null,
  version text,
  license public.license_type not null,
  seller_id uuid not null references public.profiles (id) on delete restrict,
  country text not null default 'ES' check (country ~ '^[A-Z]{2}$'),
  amount_cents integer not null check (amount_cents > 0),
  currency public.currency_code not null,
  fee_bps integer not null check (fee_bps between 0 and 10000),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '15 minutes',
  order_id uuid,
  check (expires_at > created_at)
);
create index checkout_quotes_buyer_idx on public.checkout_quotes (buyer_id, created_at desc);
alter table public.checkout_quotes enable row level security;
revoke all on public.checkout_quotes from anon, authenticated;
comment on table public.checkout_quotes is
  'Precio congelado 15 minutos antes de pagar (ORD-02). Solo el servidor.';

-- ---------------------------------------------------------------------------
-- Pedido: cotización de origen, textos aceptados y sesión de pago
-- ---------------------------------------------------------------------------
alter table public.orders
  add column quote_id uuid unique references public.checkout_quotes (id) on delete set null,
  add column version_id uuid references public.artifact_versions (id) on delete set null,
  add column license public.license_type,
  add column terms_version text check (char_length(terms_version) <= 40),
  add column refunds_version text check (char_length(refunds_version) <= 40),
  add column consented_at timestamptz,
  add column stripe_checkout_url text check (stripe_checkout_url ~ '^https://'),
  add column checkout_expires_at timestamptz,
  add column status_changed_at timestamptz not null default now();
alter table public.checkout_quotes
  add constraint checkout_quotes_order_fk foreign key (order_id)
    references public.orders (id) on delete set null;
comment on column public.orders.terms_version is 'Versión de los términos aceptados al comprar (ORD-01).';
comment on column public.orders.refunds_version is 'Versión de la política de reembolsos aceptada al comprar (ORD-01).';
comment on column public.orders.consented_at is 'Momento de la aceptación expresa antes de pagar (ORD-01).';

-- Fecha del último cambio de estado (para reconciliar pagos atascados).
create function public.orders_status_changed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at := now();
  end if;
  return new;
end;
$$;
create trigger orders_status_changed before update on public.orders
  for each row execute function public.orders_status_changed();

-- ¿Hay un pago en curso o ya hecho de este comprador para este artefacto?
-- Devuelve el pedido en curso (sesión de pago aún abierta), si lo hay.
create function public.open_order_for(buyer uuid, target uuid) returns public.orders
language sql stable security definer set search_path = '' as $$
  select o.* from public.orders o
   where o.buyer_id = buyer and o.artifact_id = target
     and (o.status in ('requires_action', 'processing')
          or (o.status = 'pending' and coalesce(o.checkout_expires_at, o.created_at + interval '35 minutes') > now()))
   order by o.created_at desc
   limit 1
$$;

-- ---------------------------------------------------------------------------
-- 1. Cotizar: valida disponibilidad y congela precio, versión y licencia.
-- ---------------------------------------------------------------------------
create function public.create_checkout_quote(buyer uuid, target uuid)
returns table (
  quote_id uuid, amount_cents integer, currency public.currency_code, license public.license_type,
  version text, expires_at timestamptz, open_order_id uuid
)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  a public.artifacts;
  v public.artifact_versions;
  q public.checkout_quotes;
  open_order public.orders;
begin
  if not exists (select 1 from public.profiles where id = buyer and closed_at is null and blocked_at is null) then
    raise exception 'Usuario no encontrado' using errcode = 'P0002';
  end if;
  select * into a from public.artifacts where id = target;
  if a.id is null or not public.artifact_purchasable(target) then
    raise exception 'El artefacto no está a la venta' using errcode = 'P0002';
  end if;
  if a.creator_id = buyer then
    raise exception 'No puedes comprar tu propio artefacto' using errcode = '22023';
  end if;
  if exists (select 1 from public.entitlements e where e.buyer_id = buyer and e.artifact_id = target) then
    raise exception 'Ya tienes este artefacto' using errcode = '23505';
  end if;
  select * into v from public.artifact_versions where artifact_id = target and is_current;
  open_order := public.open_order_for(buyer, target);
  -- Cada visita a la página de compra cotiza: se borran las viejas sin pedido.
  delete from public.checkout_quotes cq
   where cq.buyer_id = buyer and cq.order_id is null and cq.expires_at < now() - interval '1 day';

  insert into public.checkout_quotes (buyer_id, artifact_id, version_id, version, license, seller_id,
                                      amount_cents, currency, fee_bps)
  values (buyer, target, v.id, v.version, a.license_type, a.creator_id,
          a.price_cents, a.currency, public.creator_fee_bps(a.creator_id))
  returning * into q;

  return query select q.id, q.amount_cents, q.currency, q.license, q.version, q.expires_at, open_order.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Crear el pedido desde una cotización vigente (sustituye a la versión de
--    20261207000900, que tomaba el precio en el momento de pagar).
-- ---------------------------------------------------------------------------
drop function public.create_checkout_order(uuid, uuid, boolean);

create function public.create_checkout_order(
  buyer uuid, quote uuid, waiver_accepted boolean, terms text, refunds text
)
returns table (
  order_id uuid, amount_cents integer, currency public.currency_code, fee_cents integer,
  destination text, title text, tagline text, slug text,
  checkout_url text, checkout_expires_at timestamptz
)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  q public.checkout_quotes;
  a public.artifacts;
  c public.profiles;
  fee integer;
  o public.orders;
begin
  if not coalesce(waiver_accepted, false) then
    raise exception 'Acepta el acceso inmediato al contenido digital para continuar' using errcode = '22023';
  end if;
  if coalesce(trim(terms), '') = '' or coalesce(trim(refunds), '') = '' then
    raise exception 'Faltan las condiciones aceptadas' using errcode = '22023';
  end if;
  select * into q from public.checkout_quotes where id = quote and buyer_id = buyer for update;
  if q.id is null then
    raise exception 'Cotización no encontrada' using errcode = 'P0002';
  end if;
  select * into a from public.artifacts where id = q.artifact_id;
  select * into c from public.profiles where id = a.creator_id;

  -- Doble clic o reintento con la misma cotización: el mismo pedido.
  if q.order_id is not null then
    select * into o from public.orders where id = q.order_id;
    if o.status = 'paid' then
      raise exception 'Ya tienes este artefacto' using errcode = '23505';
    end if;
    return query select o.id, o.amount_cents, o.currency, o.platform_fee_cents, c.stripe_account_id,
                        a.title, a.tagline, a.slug, o.stripe_checkout_url, o.checkout_expires_at;
    return;
  end if;

  if q.expires_at <= now() then
    raise exception 'El precio mostrado ha caducado: revisa el precio actual' using errcode = 'P0001';
  end if;
  if not public.artifact_purchasable(q.artifact_id) then
    raise exception 'El artefacto no está a la venta' using errcode = 'P0002';
  end if;
  if (a.price_cents, a.currency, a.license_type, a.creator_id) is distinct from
     (q.amount_cents, q.currency, q.license, q.seller_id) then
    raise exception 'El precio o las condiciones han cambiado: revisa el precio actual' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.entitlements e where e.buyer_id = buyer and e.artifact_id = q.artifact_id) then
    raise exception 'Ya tienes este artefacto' using errcode = '23505';
  end if;
  -- Otro pago en curso (otra pestaña): se continúa ese, no se abre uno nuevo.
  o := public.open_order_for(buyer, q.artifact_id);
  if o.id is not null then
    update public.checkout_quotes set order_id = o.id where id = q.id;
    return query select o.id, o.amount_cents, o.currency, o.platform_fee_cents, c.stripe_account_id,
                        a.title, a.tagline, a.slug, o.stripe_checkout_url, o.checkout_expires_at;
    return;
  end if;

  -- Provisional (sobre el precio con IVA): es la que se envía a Stripe al cobrar.
  fee := floor(q.amount_cents::bigint * q.fee_bps / 10000)::integer;
  insert into public.orders (buyer_id, artifact_id, amount_cents, platform_fee_cents, platform_fee_bps,
                             currency, withdrawal_waiver_accepted_at, quote_id, version_id, license,
                             terms_version, refunds_version, consented_at)
  values (buyer, q.artifact_id, q.amount_cents, fee, q.fee_bps, q.currency, now(), q.id,
          q.version_id, q.license, trim(terms), trim(refunds), now())
  returning * into o;
  update public.checkout_quotes set order_id = o.id where id = q.id;

  return query select o.id, o.amount_cents, o.currency, o.platform_fee_cents, c.stripe_account_id,
                      a.title, a.tagline, a.slug, null::text, null::timestamptz;
end;
$$;

-- 3. Guarda la sesión de Stripe del pedido para reutilizarla (doble clic, otra pestaña).
create function public.attach_checkout_session(target uuid, session_id text, url text, expires timestamptz)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders
     set stripe_checkout_session_id = session_id, stripe_checkout_url = url, checkout_expires_at = expires
   where id = target and status = 'pending';
end;
$$;

-- ---------------------------------------------------------------------------
-- Webhook: estados de la V2.0 (ORD-04)
-- ---------------------------------------------------------------------------
-- La sesión de pago caducó sin pagar.
create or replace function public.stripe_checkout_expired(target uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'expired'
   where id = target and status in ('pending', 'requires_action');
  return found;
end;
$$;

-- El pago diferido falló (p. ej., un adeudo rechazado).
create function public.stripe_checkout_failed(target uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'failed'
   where id = target and status in ('pending', 'requires_action', 'processing');
  return found;
end;
$$;

-- Pago diferido iniciado: aún no hay dinero ni acceso.
create function public.stripe_checkout_processing(target uuid, session_id text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'processing', stripe_checkout_session_id = session_id
   where id = target and status in ('pending', 'requires_action');
  return found;
end;
$$;

-- stripe_checkout_completed admite ya los estados nuevos: un pedido caducado o
-- en curso que al final se paga pasa a pagado (pago tardío, ORD-04).
create or replace function public.stripe_checkout_completed(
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
  if o.status in ('paid', 'refunded', 'refund_pending', 'disputed') then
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

-- El cierre de cuenta tampoco puede dejar a medias un pago en curso.
create or replace function public.close_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  p public.profiles;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  select * into p from public.profiles where id = me for update;
  if p.closed_at is not null then
    return;
  end if;
  if p.role = 'admin' then
    raise exception 'Una cuenta de administración no se cierra desde aquí' using errcode = '22023';
  end if;
  if exists (select 1 from public.orders o join public.artifacts a on a.id = o.artifact_id
              where (o.buyer_id = me or a.creator_id = me)
                and o.status in ('pending', 'requires_action', 'processing', 'refund_pending', 'disputed')) then
    raise exception 'Tienes un pago en curso. Espera a que termine e inténtalo de nuevo.' using errcode = '55000';
  end if;

  update public.artifacts set status = 'archived'
   where creator_id = me and status in ('approved', 'pending_review');
  delete from public.artifacts a
   where a.creator_id = me and a.status = 'draft'
     and not exists (select 1 from public.orders o where o.artifact_id = a.id)
     and not exists (select 1 from public.entitlements e where e.artifact_id = a.id);
  delete from public.favorites where user_id = me;
  delete from public.version_alerts where user_id = me;
  insert into public.email_prefs (user_id, weekly_summary, product_updates, marketing)
  values (me, false, false, false)
  on conflict (user_id) do update set weekly_summary = false, product_updates = false, marketing = false;

  update public.profiles
     set username = 'cuenta_' || substr(replace(me::text, '-', ''), 1, 12),
         display_name = null, avatar_url = null, bio = null, website = null,
         social_links = '{}'::jsonb, closed_at = now()
   where id = me;
  perform public.audit('account.close', 'profile', me::text,
                       jsonb_build_object('role', p.role));
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos: todo esto solo para el servidor.
-- ---------------------------------------------------------------------------
revoke execute on function
  public.open_order_for(uuid, uuid),
  public.create_checkout_quote(uuid, uuid),
  public.create_checkout_order(uuid, uuid, boolean, text, text),
  public.attach_checkout_session(uuid, text, text, timestamptz),
  public.stripe_checkout_failed(uuid),
  public.stripe_checkout_processing(uuid, text)
  from public, anon, authenticated;
grant execute on function
  public.open_order_for(uuid, uuid),
  public.create_checkout_quote(uuid, uuid),
  public.create_checkout_order(uuid, uuid, boolean, text, text),
  public.attach_checkout_session(uuid, text, text, timestamptz),
  public.stripe_checkout_failed(uuid),
  public.stripe_checkout_processing(uuid, text)
  to service_role;
grant all on public.checkout_quotes to service_role;
