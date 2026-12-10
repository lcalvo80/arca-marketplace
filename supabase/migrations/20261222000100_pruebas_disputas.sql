-- V12 (resto): pruebas de las disputas (SUP-05).
--
-- · Cuando un banco abre una disputa, Arca reúne lo que sabe del pedido
--   (qué se vendió, cuándo, qué textos aceptó la persona compradora, sus
--   descargas y sus solicitudes de devolución) y lo deja en Stripe como
--   BORRADOR. Stripe no lo envía al banco.
-- · Finanzas lo revisa en /admin/disputas y lo envía antes de la fecha límite.
--   Enviar es definitivo: Stripe solo admite un envío por disputa.
-- · Cada disputa tiene su fila aquí, con la fecha límite propia de Stripe.

create table public.dispute_cases (
  dispute_id text primary key check (dispute_id ~ '^(dp|du)_[A-Za-z0-9]+$'),
  order_id uuid not null references public.orders (id) on delete restrict,
  amount_cents integer not null check (amount_cents >= 0),
  due_by timestamptz,
  -- open: sin borrador · draft: borrador en Stripe · draft_failed: no se pudo
  -- guardar · submitted: enviado al banco · won / lost: resuelta.
  status text not null default 'open'
    check (status in ('open', 'draft', 'draft_failed', 'submitted', 'won', 'lost')),
  prepared_at timestamptz,
  submitted_at timestamptz,
  submitted_by uuid references public.profiles (id) on delete set null,
  error text check (char_length(error) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dispute_cases_order_idx on public.dispute_cases (order_id);
create index dispute_cases_active_idx on public.dispute_cases (due_by) where status in ('open', 'draft', 'draft_failed');
alter table public.dispute_cases enable row level security;
revoke all on public.dispute_cases from anon, authenticated;
create trigger dispute_cases_updated_at before update on public.dispute_cases
  for each row execute function public.set_updated_at();
comment on table public.dispute_cases is 'Disputas de Stripe y el estado de sus pruebas (SUP-05).';

-- Las disputas ya abiertas antes de esta migración (constan en el libro).
insert into public.dispute_cases (dispute_id, order_id, amount_cents, due_by, status)
select e.provider_ref, e.order_id,
       coalesce((select sum(l.debit_cents) from public.ledger_lines l
                  where l.entry_id = e.id and l.account = 'dispute_hold'), 0)::integer,
       o.dispute_due_by,
       case
         when exists (select 1 from public.ledger_entries c
                       where c.event_key = 'dispute_closed:' || e.provider_ref and c.kind = 'dispute_won') then 'won'
         when exists (select 1 from public.ledger_entries c
                       where c.event_key = 'dispute_closed:' || e.provider_ref and c.kind = 'dispute_lost') then 'lost'
         else 'open'
       end
  from public.ledger_entries e
  join public.orders o on o.id = e.order_id
 where e.kind = 'dispute_opened' and e.provider_ref ~ '^(dp|du)_[A-Za-z0-9]+$'
on conflict (dispute_id) do nothing;

-- ---------------------------------------------------------------------------
-- Lo que se sabe del pedido de una disputa (para redactar las pruebas)
-- ---------------------------------------------------------------------------
create function public.dispute_facts(dispute text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'dispute_id', d.dispute_id,
    'order_id', o.id,
    'amount_cents', o.amount_cents,
    'currency', o.currency,
    'paid_at', o.created_at,
    'terms_version', o.terms_version,
    'refunds_version', o.refunds_version,
    'consented_at', o.consented_at,
    'waiver_accepted_at', o.withdrawal_waiver_accepted_at,
    'artifact_title', a.title,
    'artifact_slug', a.slug,
    'buyer_username', p.username,
    'buyer_email', u.email,
    'downloads', coalesce((
      select jsonb_agg(jsonb_build_object('at', x.created_at, 'version', x.version) order by x.created_at)
        from (select dl.created_at, v.version
                from public.downloads dl
                join public.artifact_versions v on v.id = dl.artifact_version_id
               where dl.user_id = o.buyer_id and v.artifact_id = o.artifact_id
                 and dl.created_at >= o.created_at
               order by dl.created_at
               limit 50) x), '[]'::jsonb),
    'refund_requests', coalesce((
      select jsonb_agg(jsonb_build_object('at', r.created_at, 'reason', r.reason, 'status', r.status,
                                          'remedy', r.remedy, 'amount_cents', r.amount_cents)
                       order by r.created_at)
        from public.refund_requests r where r.order_id = o.id), '[]'::jsonb),
    'refunded_cents', o.refunded_cents
  )
    from public.dispute_cases d
    join public.orders o on o.id = d.order_id
    join public.artifacts a on a.id = o.artifact_id
    join public.profiles p on p.id = o.buyer_id
    left join auth.users u on u.id = o.buyer_id
   where d.dispute_id = dispute;
$$;

-- ---------------------------------------------------------------------------
-- Para el webhook y el servidor (clave secreta)
-- ---------------------------------------------------------------------------

-- Abre la ficha de la disputa (o actualiza la fecha límite si ya existía).
create function public.dispute_case_open(dispute text, payment_intent text, amount integer, due_by timestamptz default null)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
begin
  select id into target from public.orders where stripe_payment_intent_id = payment_intent;
  if target is null then
    return false;
  end if;
  insert into public.dispute_cases (dispute_id, order_id, amount_cents, due_by)
  values (dispute, target, greatest(coalesce(amount, 0), 0), due_by)
  on conflict (dispute_id) do update set due_by = coalesce(excluded.due_by, public.dispute_cases.due_by);
  return true;
end;
$$;

-- Resultado de guardar el borrador en Stripe. No toca las ya enviadas o resueltas.
create function public.dispute_case_prepared(dispute text, failure text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.dispute_cases
     set status = case when failure is null then 'draft' else 'draft_failed' end,
         prepared_at = case when failure is null then now() else prepared_at end,
         error = left(failure, 500)
   where dispute_id = dispute and status in ('open', 'draft', 'draft_failed');
end;
$$;

-- La disputa se resolvió (charge.dispute.closed).
create function public.dispute_case_closed(dispute text, won boolean) returns void
language sql security definer set search_path = '' as $$
  update public.dispute_cases set status = case when won then 'won' else 'lost' end, error = null
   where dispute_id = dispute;
$$;

-- ---------------------------------------------------------------------------
-- Para finanzas (/admin/disputas)
-- ---------------------------------------------------------------------------
create function public.admin_disputes(only_active boolean default true)
returns table (
  dispute_id text, order_id uuid, status text, amount_cents integer, currency public.currency_code,
  due_by timestamptz, prepared_at timestamptz, submitted_at timestamptz, submitted_by text,
  error text, created_at timestamptz, facts jsonb
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  return query
    select d.dispute_id, d.order_id, d.status, d.amount_cents, o.currency, d.due_by, d.prepared_at,
           d.submitted_at, s.username, d.error, d.created_at, public.dispute_facts(d.dispute_id)
      from public.dispute_cases d
      join public.orders o on o.id = d.order_id
      left join public.profiles s on s.id = d.submitted_by
     where not only_active or d.status in ('open', 'draft', 'draft_failed')
     order by d.status in ('open', 'draft', 'draft_failed') desc, d.due_by nulls last, d.created_at desc
     limit 200;
end;
$$;

-- Antes de llamar a Stripe: quien envía es de finanzas y la disputa sigue
-- pendiente de pruebas. Devuelve los datos para redactarlas.
create function public.admin_dispute_to_submit(dispute text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_staff('finance');
  if not exists (select 1 from public.dispute_cases
                  where dispute_id = dispute and status in ('open', 'draft', 'draft_failed')) then
    raise exception 'La disputa no existe o ya tiene las pruebas enviadas' using errcode = 'P0002';
  end if;
  return public.dispute_facts(dispute);
end;
$$;

-- Después de que Stripe acepte el envío.
create function public.admin_dispute_submitted(dispute text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_staff('finance');
  target uuid;
begin
  update public.dispute_cases
     set status = 'submitted', submitted_at = now(), submitted_by = me, error = null
   where dispute_id = dispute and status in ('open', 'draft', 'draft_failed')
  returning order_id into target;
  if target is null then
    raise exception 'La disputa no existe o ya tiene las pruebas enviadas' using errcode = 'P0002';
  end if;
  perform public.audit('order.dispute_evidence_submitted', 'order', target::text,
                       jsonb_build_object('dispute', dispute));
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
revoke execute on function
  public.dispute_facts(text),
  public.dispute_case_open(text, text, integer, timestamptz),
  public.dispute_case_prepared(text, text),
  public.dispute_case_closed(text, boolean),
  public.admin_disputes(boolean),
  public.admin_dispute_to_submit(text),
  public.admin_dispute_submitted(text)
  from public, anon, authenticated;
grant execute on function
  public.dispute_facts(text),
  public.dispute_case_open(text, text, integer, timestamptz),
  public.dispute_case_prepared(text, text),
  public.dispute_case_closed(text, boolean)
  to service_role;
grant execute on function
  public.admin_disputes(boolean),
  public.admin_dispute_to_submit(text),
  public.admin_dispute_submitted(text)
  to authenticated;
