-- V11: libro contable (PAY-03, PAY-04, FIN-01).
--
-- · Libro auxiliar de solo anotación: cada movimiento de dinero es un asiento
--   con líneas de debe y haber que suman cero. Nada se edita ni se borra: un
--   reembolso o una disputa añaden asientos que compensan la venta.
-- · Cada asiento lleva una clave única del hecho que lo origina (pedido,
--   reembolso, disputa…): repetir un aviso de Stripe no duplica asientos.
-- · Cuentas (desde el punto de vista de Arca, que vende — D03):
--     stripe_balance   saldo de Arca en Stripe (activo)
--     vat_payable      IVA que Arca debe ingresar (pasivo)
--     fee_revenue      comisión de Arca (ingreso)
--     creator_payable  lo que Arca debe al creador (pasivo, por creador)
--     dispute_hold     dinero retenido por Stripe durante una disputa (activo)
--     adjustments      ajustes manuales aprobados por dos personas
-- · El saldo de cada creador sale del libro: ventas netas − transferido.

create type public.ledger_kind as enum (
  'sale', 'transfer', 'refund', 'transfer_reversal',
  'dispute_opened', 'dispute_won', 'dispute_lost', 'adjustment'
);
create type public.ledger_account as enum (
  'stripe_balance', 'vat_payable', 'fee_revenue', 'creator_payable', 'dispute_hold', 'adjustments'
);

create table public.ledger_entries (
  id bigint generated always as identity primary key,
  event_key text not null unique check (char_length(event_key) between 3 and 200),
  kind public.ledger_kind not null,
  order_id uuid references public.orders (id) on delete restrict,
  creator_id uuid references public.profiles (id) on delete restrict,
  currency public.currency_code not null default 'EUR',
  memo text not null default '' check (char_length(memo) <= 500),
  provider_ref text check (char_length(provider_ref) <= 200),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index ledger_entries_order_idx on public.ledger_entries (order_id);
create index ledger_entries_creator_idx on public.ledger_entries (creator_id, created_at desc);

create table public.ledger_lines (
  id bigint generated always as identity primary key,
  entry_id bigint not null references public.ledger_entries (id) on delete restrict,
  account public.ledger_account not null,
  creator_id uuid references public.profiles (id) on delete restrict,
  debit_cents bigint not null default 0 check (debit_cents >= 0),
  credit_cents bigint not null default 0 check (credit_cents >= 0),
  check ((debit_cents > 0) <> (credit_cents > 0)),
  -- Solo la cuenta del creador lleva creador.
  check ((account = 'creator_payable') = (creator_id is not null))
);
create index ledger_lines_entry_idx on public.ledger_lines (entry_id);
create index ledger_lines_creator_idx on public.ledger_lines (creator_id) where creator_id is not null;

alter table public.ledger_entries enable row level security;
alter table public.ledger_lines enable row level security;
revoke all on public.ledger_entries, public.ledger_lines from anon, authenticated;
comment on table public.ledger_entries is 'Libro auxiliar de solo anotación (PAY-03). Solo el servidor escribe.';

-- Nada se edita ni se borra.
create function public.ledger_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'El libro contable no se modifica: añade un asiento que compense' using errcode = '55000';
end;
$$;
create trigger ledger_entries_append_only before update or delete on public.ledger_entries
  for each row execute function public.ledger_append_only();
create trigger ledger_lines_append_only before update or delete on public.ledger_lines
  for each row execute function public.ledger_append_only();

-- Cada asiento cuadra (debe = haber) al terminar la transacción.
create function public.ledger_entry_balanced() returns trigger
language plpgsql set search_path = '' as $$
declare
  d bigint;
  c bigint;
begin
  select coalesce(sum(debit_cents), 0), coalesce(sum(credit_cents), 0) into d, c
    from public.ledger_lines where entry_id = new.entry_id;
  if d <> c or d = 0 then
    raise exception 'Asiento % descuadrado: debe % y haber %', new.entry_id, d, c using errcode = '23514';
  end if;
  return null;
end;
$$;
create constraint trigger ledger_lines_balanced after insert on public.ledger_lines
  deferrable initially deferred for each row execute function public.ledger_entry_balanced();

-- ---------------------------------------------------------------------------
-- Anotar un asiento. `lines` es un array JSON de
-- {account, debit, credit[, creator]}; las líneas a cero se ignoran.
-- Devuelve false si la clave ya existía (aviso repetido).
-- ---------------------------------------------------------------------------
create function public.ledger_post(
  key text, entry_kind public.ledger_kind, target_order uuid, creator uuid,
  entry_currency public.currency_code, note text, lines jsonb, ref text default null
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  new_id bigint;
  l jsonb;
begin
  insert into public.ledger_entries (event_key, kind, order_id, creator_id, currency, memo, provider_ref, created_by)
  values (key, entry_kind, target_order, creator, coalesce(entry_currency, 'EUR'), coalesce(note, ''), ref,
          (select auth.uid()))
  on conflict (event_key) do nothing
  returning id into new_id;
  if new_id is null then
    return false;
  end if;
  for l in select * from jsonb_array_elements(lines) loop
    if coalesce((l ->> 'debit')::bigint, 0) = 0 and coalesce((l ->> 'credit')::bigint, 0) = 0 then
      continue;
    end if;
    insert into public.ledger_lines (entry_id, account, creator_id, debit_cents, credit_cents)
    values (new_id, (l ->> 'account')::public.ledger_account,
            case when l ->> 'account' = 'creator_payable' then creator end,
            coalesce((l ->> 'debit')::bigint, 0), coalesce((l ->> 'credit')::bigint, 0));
  end loop;
  return true;
end;
$$;

-- Lo que el creador se queda de un pedido: precio − IVA − comisión final.
create function public.order_creator_net(o public.orders) returns integer
language sql immutable set search_path = '' as $$
  select greatest(o.amount_cents - o.tax_cents - o.platform_fee_cents, 0)
$$;

-- Venta y transferencia al creador de un pedido pagado. La transferencia es
-- la neta: lo transferido al cobrar menos lo recuperado por el ajuste de IVA.
create function public.ledger_post_sale(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  creator uuid;
  net integer;
begin
  select * into o from public.orders where id = target;
  if o.id is null or o.amount_cents = 0 then
    return;
  end if;
  select a.creator_id into creator from public.artifacts a where a.id = o.artifact_id;
  net := public.order_creator_net(o);
  perform public.ledger_post('sale:' || o.id, 'sale', o.id, creator, o.currency,
    'Venta', jsonb_build_array(
      jsonb_build_object('account', 'stripe_balance', 'debit', o.amount_cents),
      jsonb_build_object('account', 'vat_payable', 'credit', o.tax_cents),
      jsonb_build_object('account', 'fee_revenue', 'credit', o.platform_fee_cents),
      jsonb_build_object('account', 'creator_payable', 'credit', net)),
    o.stripe_payment_intent_id);
  perform public.ledger_post('transfer:' || o.id, 'transfer', o.id, creator, o.currency,
    'Transferencia al creador (neta de ajustes)', jsonb_build_array(
      jsonb_build_object('account', 'creator_payable', 'debit', net),
      jsonb_build_object('account', 'stripe_balance', 'credit', net)),
    o.stripe_payment_intent_id);
end;
$$;

-- Reembolso total: compensa la venta. La comisión la asume Arca y la parte
-- del creador queda pendiente de recuperar (ver ledger_transfer_reversed).
create function public.ledger_post_refund(target uuid, key text, note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  creator uuid;
begin
  select * into o from public.orders where id = target;
  if o.id is null or o.amount_cents = 0 then
    return;
  end if;
  select a.creator_id into creator from public.artifacts a where a.id = o.artifact_id;
  perform public.ledger_post(key, 'refund', o.id, creator, o.currency, note, jsonb_build_array(
      jsonb_build_object('account', 'vat_payable', 'debit', o.tax_cents),
      jsonb_build_object('account', 'fee_revenue', 'debit', o.platform_fee_cents),
      jsonb_build_object('account', 'creator_payable', 'debit', public.order_creator_net(o)),
      jsonb_build_object('account', 'stripe_balance', 'credit', o.amount_cents)),
    o.stripe_payment_intent_id);
end;
$$;

-- El reembolso recuperó del creador `cents` de su transferencia.
create function public.ledger_transfer_reversed(target uuid, cents integer, ref text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  creator uuid;
begin
  if cents is null or cents <= 0 then
    return false;
  end if;
  select * into o from public.orders where id = target;
  if o.id is null then
    raise exception 'Pedido no encontrado' using errcode = 'P0002';
  end if;
  select a.creator_id into creator from public.artifacts a where a.id = o.artifact_id;
  return public.ledger_post('transfer_reversal:' || o.id, 'transfer_reversal', o.id, creator, o.currency,
    'Recuperado del creador por el reembolso', jsonb_build_array(
      jsonb_build_object('account', 'stripe_balance', 'debit', cents),
      jsonb_build_object('account', 'creator_payable', 'credit', cents)),
    ref);
end;
$$;

-- ---------------------------------------------------------------------------
-- Ganchos en los avisos de Stripe que ya existían
-- ---------------------------------------------------------------------------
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
  perform public.ledger_post_sale(o.id);

  perform public.audit('order.paid', 'order', target::text,
                       jsonb_build_object('amount_total', charged, 'expected', o.amount_cents,
                                          'amount_mismatch', charged <> o.amount_cents));
  return query select true, public.order_transfer_reversal(o);
end;
$$;

create or replace function public.stripe_charge_refunded(payment_intent text, fully boolean) returns boolean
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
  if o.status not in ('paid', 'refund_pending') then
    return false;
  end if;
  update public.orders set status = 'refunded' where id = o.id;
  delete from public.entitlements where buyer_id = o.buyer_id and artifact_id = o.artifact_id and order_id = o.id;
  update public.artifacts set sales_count = greatest(sales_count - 1, 0) where id = o.artifact_id;
  perform public.ledger_post_refund(o.id, 'refund:' || o.id, 'Reembolso total');
  perform public.audit('order.refunded', 'order', o.id::text, '{}'::jsonb);
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Disputas (contracargos): Stripe retiene el importe; si se gana, vuelve; si
-- se pierde, se compensa la venta como un reembolso y se retira el acceso.
-- ---------------------------------------------------------------------------
create function public.stripe_dispute_opened(payment_intent text, dispute text, amount integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  creator uuid;
  held integer;
begin
  select * into o from public.orders where stripe_payment_intent_id = payment_intent for update;
  if o.id is null then
    raise exception 'Pedido no encontrado para ese pago' using errcode = 'P0002';
  end if;
  select a.creator_id into creator from public.artifacts a where a.id = o.artifact_id;
  held := least(greatest(coalesce(amount, o.amount_cents), 0), o.amount_cents);
  if not public.ledger_post('dispute_opened:' || dispute, 'dispute_opened', o.id, creator, o.currency,
      'Disputa abierta: Stripe retiene el importe', jsonb_build_array(
        jsonb_build_object('account', 'dispute_hold', 'debit', held),
        jsonb_build_object('account', 'stripe_balance', 'credit', held)), dispute) then
    return false;
  end if;
  if o.status = 'paid' then
    update public.orders set status = 'disputed' where id = o.id;
  end if;
  perform public.audit('order.dispute_opened', 'order', o.id::text,
                       jsonb_build_object('dispute', dispute, 'amount', held));
  return true;
end;
$$;

create function public.stripe_dispute_closed(payment_intent text, dispute text, won boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  creator uuid;
  held bigint;
begin
  select * into o from public.orders where stripe_payment_intent_id = payment_intent for update;
  if o.id is null then
    raise exception 'Pedido no encontrado para ese pago' using errcode = 'P0002';
  end if;
  select a.creator_id into creator from public.artifacts a where a.id = o.artifact_id;
  select l.debit_cents into held
    from public.ledger_entries e join public.ledger_lines l on l.entry_id = e.id
   where e.event_key = 'dispute_opened:' || dispute and l.account = 'dispute_hold';
  if held is null then
    raise exception 'Disputa desconocida' using errcode = 'P0002';
  end if;

  if won then
    if not public.ledger_post('dispute_closed:' || dispute, 'dispute_won', o.id, creator, o.currency,
        'Disputa ganada: Stripe devuelve el importe', jsonb_build_array(
          jsonb_build_object('account', 'stripe_balance', 'debit', held),
          jsonb_build_object('account', 'dispute_hold', 'credit', held)), dispute) then
      return false;
    end if;
    update public.orders set status = 'paid' where id = o.id and status = 'disputed';
  else
    -- Perdida: el dinero retenido ya no vuelve y la venta se compensa. Si la
    -- disputa fue por menos del total, la diferencia va a ajustes para revisarla.
    if not public.ledger_post('dispute_closed:' || dispute, 'dispute_lost', o.id, creator, o.currency,
        'Disputa perdida: se compensa la venta', jsonb_build_array(
          jsonb_build_object('account', 'vat_payable', 'debit', o.tax_cents),
          jsonb_build_object('account', 'fee_revenue', 'debit', o.platform_fee_cents),
          jsonb_build_object('account', 'creator_payable', 'debit', public.order_creator_net(o)),
          jsonb_build_object('account', 'dispute_hold', 'credit', held),
          jsonb_build_object('account', 'adjustments', 'credit', o.amount_cents - held)), dispute) then
      return false;
    end if;
    if o.status in ('paid', 'disputed') then
      update public.orders set status = 'refunded' where id = o.id;
      delete from public.entitlements where buyer_id = o.buyer_id and artifact_id = o.artifact_id and order_id = o.id;
      update public.artifacts set sales_count = greatest(sales_count - 1, 0) where id = o.artifact_id;
    end if;
  end if;
  perform public.audit(case when won then 'order.dispute_won' else 'order.dispute_lost' end,
                       'order', o.id::text, jsonb_build_object('dispute', dispute));
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Ajustes manuales con doble aprobación (PAY-04): una persona de finanzas lo
-- propone y otra distinta lo aprueba; solo entonces se anota.
-- ---------------------------------------------------------------------------
create table public.ledger_adjustments (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete restrict,
  -- Positivo: Arca debe más al creador; negativo: el creador debe a Arca.
  amount_cents integer not null check (amount_cents <> 0 and abs(amount_cents) <= 1000000),
  reason text not null check (char_length(reason) between 10 and 500),
  order_id uuid references public.orders (id) on delete restrict,
  requested_by uuid not null references public.profiles (id) on delete restrict,
  requested_at timestamptz not null default now(),
  decided_by uuid references public.profiles (id) on delete restrict,
  decided_at timestamptz,
  approved boolean,
  check ((decided_by is null) = (decided_at is null) and (decided_at is null) = (approved is null)),
  check (decided_by is null or decided_by <> requested_by)
);
alter table public.ledger_adjustments enable row level security;
revoke all on public.ledger_adjustments from anon, authenticated;

create function public.admin_request_adjustment(creator uuid, amount integer, reason text, target_order uuid default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('finance');
  new_id uuid;
begin
  if not exists (select 1 from public.profiles where id = creator and role in ('creator', 'admin')) then
    raise exception 'El usuario no es creador' using errcode = '22023';
  end if;
  insert into public.ledger_adjustments (creator_id, amount_cents, reason, order_id, requested_by)
  values (creator, amount, btrim(reason), target_order, me)
  returning id into new_id;
  perform public.audit('ledger.adjustment_requested', 'ledger_adjustment', new_id::text,
                       jsonb_build_object('creator', creator, 'amount', amount));
  return new_id;
end;
$$;

create function public.admin_decide_adjustment(target uuid, approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('finance');
  a public.ledger_adjustments;
begin
  select * into a from public.ledger_adjustments where id = target for update;
  if a.id is null then
    raise exception 'Ajuste no encontrado' using errcode = 'P0002';
  end if;
  if a.decided_at is not null then
    raise exception 'Este ajuste ya está decidido' using errcode = '22023';
  end if;
  if a.requested_by = me then
    raise exception 'Lo tiene que aprobar otra persona' using errcode = '42501';
  end if;
  update public.ledger_adjustments set decided_by = me, decided_at = now(), approved = approve where id = target;
  if approve then
    perform public.ledger_post('adjustment:' || a.id, 'adjustment', a.order_id, a.creator_id, 'EUR', a.reason,
      case when a.amount_cents > 0 then jsonb_build_array(
        jsonb_build_object('account', 'adjustments', 'debit', a.amount_cents),
        jsonb_build_object('account', 'creator_payable', 'credit', a.amount_cents))
      else jsonb_build_array(
        jsonb_build_object('account', 'creator_payable', 'debit', -a.amount_cents),
        jsonb_build_object('account', 'adjustments', 'credit', -a.amount_cents)) end);
  end if;
  perform public.audit(case when approve then 'ledger.adjustment_approved' else 'ledger.adjustment_rejected' end,
                       'ledger_adjustment', target::text, '{}'::jsonb);
end;
$$;

create function public.admin_list_adjustments()
returns table (id uuid, creator_username text, amount_cents integer, reason text, requested_by text,
               requested_at timestamptz, decided_by text, approved boolean, mine boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  return query
    select a.id, c.username, a.amount_cents, a.reason, r.username, a.requested_at, d.username, a.approved,
           a.requested_by = (select auth.uid())
      from public.ledger_adjustments a
      join public.profiles c on c.id = a.creator_id
      join public.profiles r on r.id = a.requested_by
      left join public.profiles d on d.id = a.decided_by
     order by a.decided_at is not null, a.requested_at desc
     limit 200;
end;
$$;

-- ---------------------------------------------------------------------------
-- Consultas
-- ---------------------------------------------------------------------------
-- Saldo de cada cuenta del libro (para finanzas) y comprobación de que cuadra.
create function public.admin_ledger_balances()
returns table (account public.ledger_account, currency public.currency_code, balance_cents bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  return query
    select l.account, e.currency, sum(l.debit_cents - l.credit_cents)::bigint
      from public.ledger_lines l join public.ledger_entries e on e.id = l.entry_id
     group by l.account, e.currency
     order by l.account;
end;
$$;

create function public.admin_ledger_entries(max_count integer default 100)
returns table (id bigint, created_at timestamptz, kind public.ledger_kind, event_key text, memo text,
               order_id uuid, creator_username text, currency public.currency_code, amount_cents bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  return query
    select e.id, e.created_at, e.kind, e.event_key, e.memo, e.order_id, p.username, e.currency,
           (select sum(l.debit_cents) from public.ledger_lines l where l.entry_id = e.id)::bigint
      from public.ledger_entries e
      left join public.profiles p on p.id = e.creator_id
     order by e.id desc
     limit least(greatest(coalesce(max_count, 100), 1), 500);
end;
$$;

-- Saldo del creador con sesión, separado por conceptos (PAY-04). Positivo:
-- Arca le debe; negativo: debe a Arca (por ejemplo, tras una disputa perdida).
create function public.my_ledger_summary()
returns table (sales_net_cents bigint, transferred_cents bigint, recovered_cents bigint,
               refunded_cents bigint, adjustments_cents bigint, balance_cents bigint)
language sql stable security definer set search_path = '' as $$
  select
    coalesce(sum(l.credit_cents) filter (where e.kind = 'sale'), 0)::bigint,
    coalesce(sum(l.debit_cents) filter (where e.kind = 'transfer'), 0)::bigint,
    coalesce(sum(l.credit_cents) filter (where e.kind = 'transfer_reversal'), 0)::bigint,
    coalesce(sum(l.debit_cents) filter (where e.kind in ('refund', 'dispute_lost')), 0)::bigint,
    coalesce(sum(l.credit_cents - l.debit_cents) filter (where e.kind = 'adjustment'), 0)::bigint,
    coalesce(sum(l.credit_cents - l.debit_cents), 0)::bigint
  from public.ledger_lines l
  join public.ledger_entries e on e.id = l.entry_id
  where l.account = 'creator_payable' and l.creator_id = (select auth.uid())
$$;

-- ---------------------------------------------------------------------------
-- Pedidos anteriores al libro: se anotan una vez.
-- ---------------------------------------------------------------------------
do $$
declare
  o record;
begin
  for o in select id, status from public.orders
            where status in ('paid', 'refunded', 'disputed') and amount_cents > 0
            order by created_at loop
    perform public.ledger_post_sale(o.id);
    if o.status = 'refunded' then
      perform public.ledger_post_refund(o.id, 'refund:' || o.id, 'Reembolso total (anterior al libro)');
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
revoke execute on function
  public.ledger_post(text, public.ledger_kind, uuid, uuid, public.currency_code, text, jsonb, text),
  public.order_creator_net(public.orders),
  public.ledger_post_sale(uuid),
  public.ledger_post_refund(uuid, text, text),
  public.ledger_transfer_reversed(uuid, integer, text),
  public.stripe_dispute_opened(text, text, integer),
  public.stripe_dispute_closed(text, text, boolean),
  public.admin_request_adjustment(uuid, integer, text, uuid),
  public.admin_decide_adjustment(uuid, boolean),
  public.admin_list_adjustments(),
  public.admin_ledger_balances(),
  public.admin_ledger_entries(integer),
  public.my_ledger_summary()
  from public, anon;
revoke execute on function
  public.ledger_post(text, public.ledger_kind, uuid, uuid, public.currency_code, text, jsonb, text),
  public.order_creator_net(public.orders),
  public.ledger_post_sale(uuid),
  public.ledger_post_refund(uuid, text, text),
  public.ledger_transfer_reversed(uuid, integer, text),
  public.stripe_dispute_opened(text, text, integer),
  public.stripe_dispute_closed(text, text, boolean)
  from authenticated;
grant execute on function
  public.ledger_transfer_reversed(uuid, integer, text),
  public.stripe_dispute_opened(text, text, integer),
  public.stripe_dispute_closed(text, text, boolean)
  to service_role;
grant execute on function
  public.admin_request_adjustment(uuid, integer, text, uuid),
  public.admin_decide_adjustment(uuid, boolean),
  public.admin_list_adjustments(),
  public.admin_ledger_balances(),
  public.admin_ledger_entries(integer),
  public.my_ledger_summary()
  to authenticated;
grant select on public.ledger_entries, public.ledger_lines, public.ledger_adjustments to service_role;
