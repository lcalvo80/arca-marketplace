-- V12: devoluciones, desistimiento y conformidad (SUP-04, SUP-05).
--
-- · La persona que compró pide una devolución desde su pedido indicando el
--   motivo: no le llegó, no funciona como se describe, no es compatible,
--   desistimiento (solo si no consintió el acceso inmediato) u otro. Se abre a
--   la vez un caso de soporte, que sirve de acuse y de conversación.
-- · Soporte o finanzas deciden con una de las vías legales: corrección,
--   reducción del precio (devolución parcial), resolución (devolución total),
--   desistimiento o rechazo motivado (con posibilidad de reclamar). No hay un
--   rechazo automático por haber descargado.
-- · Nunca se devuelve más de lo cobrado: el importe aprobado no puede pasar de
--   lo que queda por devolver. Cada devolución lleva su clave de Stripe.
-- · El libro contable compensa cada devolución, total o parcial, en
--   proporción; la comisión de Arca no se revierte dos veces.

create type public.refund_reason as enum ('not_supplied', 'not_conforming', 'incompatible', 'withdrawal', 'other');
create type public.refund_remedy as enum ('correction', 'price_reduction', 'termination', 'withdrawal', 'rejected');
create type public.refund_request_status as enum ('open', 'correcting', 'approved', 'refunded', 'rejected', 'failed');

alter table public.orders
  add column refunded_cents integer not null default 0 check (refunded_cents >= 0),
  add column dispute_due_by timestamptz;
alter table public.orders add constraint orders_refunded_not_above_amount check (refunded_cents <= amount_cents);

create table public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  ticket_id uuid references public.tickets (id) on delete set null,
  reason public.refund_reason not null,
  description text not null check (char_length(description) between 10 and 2000),
  -- Lo que había al pedirla: si consintió el acceso inmediato y cuándo compró.
  consent_given boolean not null,
  within_withdrawal_period boolean not null,
  status public.refund_request_status not null default 'open',
  remedy public.refund_remedy,
  amount_cents integer check (amount_cents is null or amount_cents > 0),
  decision_reason text check (char_length(decision_reason) <= 1000),
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  stripe_refund_id text,
  created_at timestamptz not null default now(),
  -- Plazo para decidir (72 h, como el soporte normal; D06).
  due_at timestamptz not null default now() + interval '72 hours',
  updated_at timestamptz not null default now()
);
create unique index refund_requests_one_open on public.refund_requests (order_id)
  where status in ('open', 'correcting', 'approved');
create index refund_requests_status_idx on public.refund_requests (status, due_at);
alter table public.refund_requests enable row level security;
revoke all on public.refund_requests from anon, authenticated;
create trigger refund_requests_updated_at before update on public.refund_requests
  for each row execute function public.set_updated_at();
comment on table public.refund_requests is 'Solicitudes de devolución y su decisión (SUP-04, SUP-05).';

-- Lo que aún se puede devolver de un pedido: cobrado − devuelto − aprobado en curso.
create function public.order_refundable(target uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(o.amount_cents - o.refunded_cents
    - coalesce((select sum(r.amount_cents) from public.refund_requests r
                 where r.order_id = o.id and r.status = 'approved'), 0), 0)::integer
  from public.orders o where o.id = target
$$;

-- ---------------------------------------------------------------------------
-- Libro contable: compensación proporcional de cada devolución (sustituye a
-- ledger_post_refund de V11, que solo contemplaba la total).
-- ---------------------------------------------------------------------------
create function public.ledger_post_refund_total(target uuid, refunded_total integer, note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  creator uuid;
  done_total bigint;
  done_vat bigint;
  done_fee bigint;
  delta integer;
  vat integer;
  fee integer;
  net integer;
begin
  select * into o from public.orders where id = target;
  if o.id is null or o.amount_cents = 0 then
    return;
  end if;
  select a.creator_id into creator from public.artifacts a where a.id = o.artifact_id;
  refunded_total := least(greatest(coalesce(refunded_total, o.amount_cents), 0), o.amount_cents);
  select coalesce(sum(l.credit_cents) filter (where l.account = 'stripe_balance'), 0),
         coalesce(sum(l.debit_cents) filter (where l.account = 'vat_payable'), 0),
         coalesce(sum(l.debit_cents) filter (where l.account = 'fee_revenue'), 0)
    into done_total, done_vat, done_fee
    from public.ledger_entries e join public.ledger_lines l on l.entry_id = e.id
   where e.order_id = o.id and e.kind = 'refund';
  delta := refunded_total - done_total;
  if delta <= 0 then
    return;
  end if;
  if refunded_total = o.amount_cents then
    -- Lo último cierra exacto, sin restos de redondeo.
    vat := o.tax_cents - done_vat;
    fee := o.platform_fee_cents - done_fee;
  else
    vat := floor(o.tax_cents::bigint * refunded_total / o.amount_cents)::integer - done_vat;
    fee := floor(o.platform_fee_cents::bigint * refunded_total / o.amount_cents)::integer - done_fee;
  end if;
  net := delta - vat - fee;
  perform public.ledger_post('refund:' || o.id || ':' || refunded_total, 'refund', o.id, creator, o.currency,
    coalesce(note, 'Devolución'), jsonb_build_array(
      jsonb_build_object('account', 'vat_payable', 'debit', vat),
      jsonb_build_object('account', 'fee_revenue', 'debit', fee),
      jsonb_build_object('account', 'creator_payable', 'debit', net),
      jsonb_build_object('account', 'stripe_balance', 'credit', delta)),
    o.stripe_payment_intent_id);
end;
$$;

-- La recuperación de la transferencia va por devolución (puede haber varias).
create or replace function public.ledger_transfer_reversed(target uuid, cents integer, ref text) returns boolean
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
  return public.ledger_post('transfer_reversal:' || o.id || ':' || coalesce(ref, ''), 'transfer_reversal',
    o.id, creator, o.currency, 'Recuperado del creador por una devolución', jsonb_build_array(
      jsonb_build_object('account', 'stripe_balance', 'debit', cents),
      jsonb_build_object('account', 'creator_payable', 'credit', cents)),
    ref);
end;
$$;

-- Parte del creador en una devolución que lleva lo devuelto de `before` a `after`.
create function public.refund_creator_share(o public.orders, before integer, after integer) returns integer
language sql immutable set search_path = '' as $$
  select case when o.amount_cents = 0 then 0 else
    (floor(public.order_creator_net(o)::bigint * after / o.amount_cents)
     - floor(public.order_creator_net(o)::bigint * before / o.amount_cents))::integer end
$$;

-- ---------------------------------------------------------------------------
-- Webhook de reembolso: ahora con el total devuelto (charge.amount_refunded).
-- Parcial: el pedido sigue pagado y con acceso (reducción del precio).
-- Total: reembolsado y sin acceso.
-- ---------------------------------------------------------------------------
drop function public.stripe_charge_refunded(text, boolean);
create function public.stripe_charge_refunded(payment_intent text, fully boolean, refunded_total integer default null)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  total integer;
begin
  select * into o from public.orders where stripe_payment_intent_id = payment_intent for update;
  if o.id is null then
    raise exception 'Pedido no encontrado para ese pago' using errcode = 'P0002';
  end if;
  if not fully and refunded_total is null then
    -- Aviso sin importe: solo queda constancia.
    perform public.audit('order.partial_refund', 'order', o.id::text, '{}'::jsonb);
    return false;
  end if;
  total := least(greatest(coalesce(refunded_total, o.amount_cents), 0), o.amount_cents);
  if fully then
    total := o.amount_cents;
  end if;
  if total <= o.refunded_cents then
    return false;
  end if;
  update public.orders set refunded_cents = total where id = o.id;
  perform public.ledger_post_refund_total(o.id, total, case when fully then 'Devolución total' else 'Devolución parcial' end);
  update public.refund_requests set status = 'refunded'
   where order_id = o.id and status = 'approved';
  if not fully then
    perform public.audit('order.partial_refund', 'order', o.id::text, jsonb_build_object('refunded_total', total));
    return false;
  end if;
  if o.status not in ('paid', 'refund_pending', 'disputed') then
    return false;
  end if;
  update public.orders set status = 'refunded' where id = o.id;
  delete from public.entitlements where buyer_id = o.buyer_id and artifact_id = o.artifact_id and order_id = o.id;
  update public.artifacts set sales_count = greatest(sales_count - 1, 0) where id = o.artifact_id;
  perform public.audit('order.refunded', 'order', o.id::text, '{}'::jsonb);
  return true;
end;
$$;

-- La disputa guarda su fecha límite para aportar pruebas (SUP-05).
drop function public.stripe_dispute_opened(text, text, integer);
create function public.stripe_dispute_opened(payment_intent text, dispute text, amount integer, due_by timestamptz default null)
returns boolean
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
  update public.orders set dispute_due_by = due_by,
         status = case when status = 'paid' then 'disputed'::public.order_status else status end
   where id = o.id;
  perform public.audit('order.dispute_opened', 'order', o.id::text,
                       jsonb_build_object('dispute', dispute, 'amount', held, 'due_by', due_by));
  return true;
end;
$$;

-- El reembolso total desde «Pedidos» queda «en trámite» hasta que Stripe confirma.
create or replace function public.admin_refund_order(target uuid, reason text)
returns table (payment_intent text, amount_cents integer, currency public.currency_code)
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  why text := btrim(coalesce(reason, ''));
  remaining integer;
begin
  perform public.require_staff('finance');
  if char_length(why) not between 5 and 500 then
    raise exception 'Explica el motivo (de 5 a 500 caracteres)' using errcode = '22023';
  end if;
  select * into o from public.orders where id = target for update;
  if o.id is null then
    raise exception 'Pedido no encontrado' using errcode = 'P0002';
  end if;
  if o.status not in ('paid', 'refund_pending') then
    raise exception 'Solo se reembolsan pedidos pagados' using errcode = '22023';
  end if;
  if o.amount_cents = 0 or o.stripe_payment_intent_id is null then
    raise exception 'Este pedido no tiene un pago de Stripe que reembolsar' using errcode = '22023';
  end if;
  remaining := o.amount_cents - o.refunded_cents;
  if remaining <= 0 then
    raise exception 'Este pedido ya está devuelto' using errcode = '22023';
  end if;
  update public.orders set status = 'refund_pending' where id = o.id and status = 'paid';
  perform public.audit('order.refund_requested', 'order', o.id::text, jsonb_build_object('reason', why));
  return query select o.stripe_payment_intent_id, remaining, o.currency;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Pedir una devolución (la persona que compró).
-- ---------------------------------------------------------------------------
create function public.request_refund(target uuid, why public.refund_reason, details text)
returns table (request_id uuid, ticket_id uuid, ticket_number bigint)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  o public.orders;
  t public.tickets;
  r public.refund_requests;
  consent boolean;
  in_period boolean;
  label text;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  select * into o from public.orders where id = target and buyer_id = me for update;
  if o.id is null then
    raise exception 'Pedido no encontrado' using errcode = 'P0002';
  end if;
  if o.status not in ('paid', 'disputed') or o.amount_cents - o.refunded_cents <= 0 then
    raise exception 'Este pedido no admite una devolución' using errcode = '22023';
  end if;
  if exists (select 1 from public.refund_requests x where x.order_id = o.id and x.status in ('open', 'correcting', 'approved')) then
    raise exception 'Ya tienes una solicitud en curso para este pedido' using errcode = '23505';
  end if;
  if char_length(coalesce(btrim(details), '')) < 10 then
    raise exception 'Explica qué pasa (al menos 10 caracteres)' using errcode = '22023';
  end if;
  consent := o.withdrawal_waiver_accepted_at is not null;
  in_period := o.created_at > now() - interval '14 days';
  label := case why
    when 'not_supplied' then 'No he recibido el producto'
    when 'not_conforming' then 'No funciona como se describe'
    when 'incompatible' then 'No es compatible'
    when 'withdrawal' then 'Desistimiento'
    else 'Otra causa' end;

  t := public.create_ticket(me, null,
         case when why = 'withdrawal' then 'withdrawal'::public.ticket_category else 'refund'::public.ticket_category end,
         'Devolución: ' || label, btrim(details), null, null, o.id);
  insert into public.refund_requests (order_id, buyer_id, ticket_id, reason, description, consent_given, within_withdrawal_period)
  values (o.id, me, t.id, why, btrim(details), consent, in_period)
  returning * into r;
  insert into public.ticket_messages (ticket_id, author_role, body)
  values (t.id, 'system',
    'Hemos recibido tu solicitud de devolución. Te responderemos en un máximo de 72 horas. '
    || case when why = 'withdrawal' and not consent and in_period
            then 'No consentiste el acceso inmediato y estás dentro de los 14 días: tu desistimiento es válido.'
            when why = 'withdrawal' and consent
            then 'Al comprar pediste acceso inmediato y aceptaste perder el desistimiento; revisaremos si el producto funciona como se describe.'
            else 'Revisaremos el caso y te propondremos una solución.' end);
  perform public.audit('refund.requested', 'order', o.id::text,
                       jsonb_build_object('request', r.id, 'reason', why, 'consent', consent, 'in_period', in_period));
  return query select r.id, t.id, t.number;
end;
$$;

-- Solicitudes de la persona con sesión (para su pedido).
create function public.my_refund_requests(target uuid)
returns table (id uuid, reason public.refund_reason, status public.refund_request_status,
               remedy public.refund_remedy, amount_cents integer, decision_reason text,
               ticket_id uuid, created_at timestamptz, decided_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, r.reason, r.status, r.remedy, r.amount_cents, r.decision_reason, r.ticket_id, r.created_at, r.decided_at
    from public.refund_requests r
   where r.order_id = target and r.buyer_id = (select auth.uid())
   order by r.created_at desc
$$;

-- ---------------------------------------------------------------------------
-- 2. Decidir (soporte decide corrección o rechazo; las devoluciones, finanzas).
-- ---------------------------------------------------------------------------
create function public.admin_refund_requests(only_open boolean default true)
returns table (id uuid, order_id uuid, buyer_username text, artifact_title text, reason public.refund_reason,
               description text, consent_given boolean, within_withdrawal_period boolean,
               status public.refund_request_status, remedy public.refund_remedy, amount_cents integer,
               refundable_cents integer, currency public.currency_code, order_amount_cents integer,
               ticket_id uuid, ticket_number bigint, created_at timestamptz, due_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (public.has_staff('support') or public.has_staff('finance')) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501';
  end if;
  return query
    select r.id, r.order_id, p.username, a.title, r.reason, r.description, r.consent_given,
           r.within_withdrawal_period, r.status, r.remedy, r.amount_cents,
           public.order_refundable(o.id), o.currency, o.amount_cents, r.ticket_id, t.number, r.created_at, r.due_at
      from public.refund_requests r
      join public.orders o on o.id = r.order_id
      join public.artifacts a on a.id = o.artifact_id
      join public.profiles p on p.id = r.buyer_id
      left join public.tickets t on t.id = r.ticket_id
     where not only_open or r.status in ('open', 'correcting', 'approved', 'failed')
     order by r.due_at
     limit 200;
end;
$$;

create function public.admin_decide_refund(target uuid, choice public.refund_remedy, amount integer, note text)
returns table (payment_intent text, refund_cents integer, creator_share_cents integer,
               currency public.currency_code, order_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r public.refund_requests;
  o public.orders;
  refundable integer;
  pay integer;
  why text := btrim(coalesce(note, ''));
begin
  select * into r from public.refund_requests where id = target for update;
  if r.id is null then
    raise exception 'Solicitud no encontrada' using errcode = 'P0002';
  end if;
  if r.status not in ('open', 'correcting', 'failed') then
    raise exception 'Esta solicitud ya está decidida' using errcode = '22023';
  end if;
  select * into o from public.orders where id = r.order_id for update;

  if choice in ('correction', 'rejected') then
    if not (public.has_staff('support') or public.has_staff('finance')) then
      raise exception 'No tienes permiso para esta acción' using errcode = '42501';
    end if;
    if char_length(why) < 10 then
      raise exception 'Explica la decisión (al menos 10 caracteres): la recibe quien la pidió' using errcode = '22023';
    end if;
    update public.refund_requests
       set status = case when choice = 'rejected' then 'rejected'::public.refund_request_status else 'correcting' end,
           remedy = choice, decision_reason = why, decided_by = me, decided_at = now()
     where id = r.id;
    if r.ticket_id is not null then
      insert into public.ticket_messages (ticket_id, author_id, author_role, body)
      values (r.ticket_id, me, 'support',
        case when choice = 'rejected'
             then 'Hemos revisado tu solicitud y no procede la devolución: ' || why
                  || E'\n\nSi no estás de acuerdo, responde a este caso y lo revisará otra persona, o acude a las vías de reclamación de consumo.'
             else 'Vamos a corregir el problema: ' || why end);
    end if;
    perform public.audit('refund.' || choice, 'order', o.id::text, jsonb_build_object('request', r.id));
    return;
  end if;

  -- Devoluciones de dinero: finanzas.
  perform public.require_staff('finance');
  if o.stripe_payment_intent_id is null or o.amount_cents = 0 then
    raise exception 'Este pedido no tiene un pago de Stripe que devolver' using errcode = '22023';
  end if;
  refundable := public.order_refundable(o.id);
  pay := case when choice = 'price_reduction' then amount else refundable end;
  if pay is null or pay <= 0 or pay > refundable then
    raise exception 'El importe debe ser mayor que 0 y no superar lo que queda por devolver (% céntimos)', refundable
      using errcode = '22023';
  end if;
  if choice = 'price_reduction' and pay = refundable then
    choice := 'termination';
  end if;
  update public.refund_requests
     set status = 'approved', remedy = choice, amount_cents = pay,
         decision_reason = nullif(why, ''), decided_by = me, decided_at = now()
   where id = r.id;
  if pay = o.amount_cents - o.refunded_cents then
    update public.orders set status = 'refund_pending' where id = o.id and status = 'paid';
  end if;
  if r.ticket_id is not null then
    insert into public.ticket_messages (ticket_id, author_id, author_role, body)
    values (r.ticket_id, me, 'support',
      'Hemos aprobado la devolución de ' || to_char(pay / 100.0, 'FM999999990.00') || ' ' || o.currency
      || '. La verás en tu medio de pago en unos días.'
      || case when pay = o.amount_cents - o.refunded_cents then ' Al completarse, el producto saldrá de tu biblioteca.' else '' end
      || case when why <> '' then E'\n\n' || why else '' end);
  end if;
  perform public.audit('refund.approved', 'order', o.id::text,
                       jsonb_build_object('request', r.id, 'remedy', choice, 'amount', pay));
  return query select o.stripe_payment_intent_id, pay,
                      public.refund_creator_share(o, o.refunded_cents, o.refunded_cents + pay), o.currency, o.id;
end;
$$;

-- 3. Resultado del envío a Stripe.
create function public.refund_request_sent(target uuid, refund text, ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if ok then
    update public.refund_requests set stripe_refund_id = refund where id = target and status = 'approved';
  else
    -- Error de Stripe: vuelve a decidirse; el pedido no queda «en trámite».
    update public.refund_requests set status = 'failed' where id = target and status = 'approved';
    update public.orders o set status = 'paid'
      from public.refund_requests r
     where r.id = target and o.id = r.order_id and o.status = 'refund_pending';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Pedidos ya reembolsados en V11: su total queda reflejado.
-- ---------------------------------------------------------------------------
update public.orders set refunded_cents = amount_cents where status = 'refunded';
drop function public.ledger_post_refund(uuid, text, text);

-- Permisos
revoke execute on function
  public.order_refundable(uuid),
  public.ledger_post_refund_total(uuid, integer, text),
  public.refund_creator_share(public.orders, integer, integer),
  public.stripe_charge_refunded(text, boolean, integer),
  public.stripe_dispute_opened(text, text, integer, timestamptz),
  public.refund_request_sent(uuid, text, boolean)
  from public, anon, authenticated;
revoke execute on function
  public.request_refund(uuid, public.refund_reason, text),
  public.my_refund_requests(uuid),
  public.admin_refund_requests(boolean),
  public.admin_decide_refund(uuid, public.refund_remedy, integer, text)
  from public, anon;
grant execute on function
  public.stripe_charge_refunded(text, boolean, integer),
  public.stripe_dispute_opened(text, text, integer, timestamptz),
  public.refund_request_sent(uuid, text, boolean),
  public.order_refundable(uuid)
  to service_role;
grant execute on function
  public.request_refund(uuid, public.refund_reason, text),
  public.my_refund_requests(uuid),
  public.admin_refund_requests(boolean),
  public.admin_decide_refund(uuid, public.refund_remedy, integer, text)
  to authenticated;
grant select on public.refund_requests to service_role;
