-- Fase 7 · Correos: preferencias, bienvenida única, destinatarios de avisos
-- de versión y datos del resumen semanal de creadores.

-- Preferencias de correo. Sin fila = valores por defecto (resumen activado).
create table public.email_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  weekly_summary boolean not null default true,
  welcome_sent_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.email_prefs enable row level security;

grant select on public.email_prefs to authenticated;
grant insert (user_id, weekly_summary) on public.email_prefs to authenticated;
grant update (weekly_summary) on public.email_prefs to authenticated;

create policy "Mis preferencias" on public.email_prefs
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Crear mis preferencias" on public.email_prefs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Cambiar mis preferencias" on public.email_prefs
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create trigger email_prefs_touch before update on public.email_prefs
  for each row execute function public.set_updated_at();

-- Marca la bienvenida como enviada. Devuelve true solo la primera vez, así el
-- correo no se repite aunque la persona entre varias veces a la vez.
create function public.claim_welcome_email(target uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  claimed boolean;
begin
  insert into public.email_prefs (user_id, welcome_sent_at)
  values (target, now())
  on conflict (user_id) do update set welcome_sent_at = now()
    where public.email_prefs.welcome_sent_at is null
  returning true into claimed;
  return coalesce(claimed, false);
end;
$$;

-- Correos de quienes pidieron aviso de versiones de un artefacto (sin bloqueados).
create function public.version_alert_recipients(target uuid)
returns table (email text)
language sql stable security definer set search_path = '' as $$
  select u.email::text
  from public.version_alerts va
  join public.profiles p on p.id = va.user_id and p.blocked_at is null
  join auth.users u on u.id = va.user_id
  where va.artifact_id = target and u.email is not null;
$$;

-- Resumen semanal: creadores con actividad desde `since` y el resumen activado.
-- net_by_currency: {"EUR": céntimos} con lo que le queda al creador.
create function public.weekly_creator_summaries(since timestamptz)
returns table (
  creator_id uuid,
  email text,
  name text,
  sales bigint,
  net_by_currency jsonb,
  reviews bigint
)
language sql stable security definer set search_path = '' as $$
  with sales as (
    select a.creator_id, o.currency,
           count(*) as n,
           sum(o.amount_cents - coalesce(o.tax_cents, 0) - o.platform_fee_cents) as net
    from public.orders o
    join public.artifacts a on a.id = o.artifact_id
    where o.status = 'paid' and o.created_at >= since
    group by a.creator_id, o.currency
  ), sales_total as (
    select creator_id, sum(n) as n,
           jsonb_object_agg(currency::text, net) as net_by_currency
    from sales group by creator_id
  ), reviews as (
    select a.creator_id, count(*) as n
    from public.reviews r
    join public.artifacts a on a.id = r.artifact_id
    where r.created_at >= since
    group by a.creator_id
  )
  select p.id, u.email::text, coalesce(p.display_name, p.username),
         coalesce(s.n, 0), coalesce(s.net_by_currency, '{}'::jsonb), coalesce(r.n, 0)
  from public.profiles p
  join auth.users u on u.id = p.id
  left join sales_total s on s.creator_id = p.id
  left join reviews r on r.creator_id = p.id
  left join public.email_prefs ep on ep.user_id = p.id
  where p.role in ('creator', 'admin')
    and p.blocked_at is null
    and u.email is not null
    and coalesce(ep.weekly_summary, true)
    and (s.n is not null or r.n is not null);
$$;

revoke execute on function public.claim_welcome_email(uuid),
  public.version_alert_recipients(uuid),
  public.weekly_creator_summaries(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_welcome_email(uuid),
  public.version_alert_recipients(uuid),
  public.weekly_creator_summaries(timestamptz) to service_role;
