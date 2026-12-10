-- C25 (PAY-04, ADR 0009): sin reservas, el saldo negativo de un creador se
-- descuenta de sus próximas ventas.
--
-- Al perder una disputa, Stripe retira el dinero del saldo de Arca, y el libro
-- ya anotaba que el creador debía su parte (creator_payable en negativo), pero
-- nadie se la pedía a Stripe. Ahora el webhook revierte la transferencia por la
-- parte del creador. Si su cuenta de Stripe no tiene saldo, se queda en
-- negativo y Stripe lo compensa solo con sus siguientes ventas.
--
-- Estas funciones dicen cuánto recuperar y anotan lo recuperado.

-- Lo que falta recuperar del creador por una disputa perdida: su parte de la
-- venta, en proporción a lo disputado. 0 si la disputa no está perdida o si ya
-- se recuperó.
create function public.dispute_recovery(dispute text)
returns table (order_id uuid, cents integer)
language plpgsql stable security definer set search_path = '' as $$
declare
  o public.orders;
  held bigint;
begin
  select l.debit_cents, e.order_id into held, order_id
    from public.ledger_entries e join public.ledger_lines l on l.entry_id = e.id
   where e.event_key = 'dispute_opened:' || dispute and l.account = 'dispute_hold';
  if order_id is null then
    raise exception 'Disputa desconocida' using errcode = 'P0002';
  end if;
  select * into o from public.orders x where x.id = order_id;
  cents := 0;
  if exists (select 1 from public.ledger_entries e
              where e.event_key = 'dispute_closed:' || dispute and e.kind = 'dispute_lost')
     and not exists (select 1 from public.ledger_entries e
                      where e.event_key = 'transfer_reversal:' || o.id || ':' || dispute)
     and o.amount_cents > 0 then
    cents := floor(public.order_creator_net(o)::bigint * least(held, o.amount_cents) / o.amount_cents)::integer;
  end if;
  return next;
end;
$$;

-- Anota en el libro lo que Stripe recuperó del creador por esa disputa. Mismo
-- tipo de asiento que en las devoluciones, para que la conciliación lo cuadre
-- con la transferencia de Stripe.
create function public.ledger_dispute_reversed(dispute text, cents integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  creator uuid;
  target uuid;
begin
  if cents is null or cents <= 0 then
    return false;
  end if;
  select e.order_id into target from public.ledger_entries e
   where e.event_key = 'dispute_opened:' || dispute;
  if target is null then
    raise exception 'Disputa desconocida' using errcode = 'P0002';
  end if;
  select * into o from public.orders where id = target;
  select a.creator_id into creator from public.artifacts a where a.id = o.artifact_id;
  if not public.ledger_post('transfer_reversal:' || o.id || ':' || dispute, 'transfer_reversal',
      o.id, creator, o.currency, 'Recuperado del creador por una disputa perdida', jsonb_build_array(
        jsonb_build_object('account', 'stripe_balance', 'debit', cents),
        jsonb_build_object('account', 'creator_payable', 'credit', cents)),
      dispute) then
    return false;
  end if;
  perform public.audit('order.dispute_recovered', 'order', o.id::text,
                       jsonb_build_object('dispute', dispute, 'cents', cents));
  return true;
end;
$$;

revoke execute on function
  public.dispute_recovery(text),
  public.ledger_dispute_reversed(text, integer)
  from public, anon, authenticated;
grant execute on function
  public.dispute_recovery(text),
  public.ledger_dispute_reversed(text, integer)
  to service_role;
