-- GTM-05 y TST-05: parar las ventas desde el panel y piloto solo con invitación.
--
-- · `sales_paused`: el admin detiene las ventas nuevas al momento, sin volver a
--   desplegar. No toca lo ya comprado ni los avisos de Stripe: un pago que ya
--   estaba abierto termina bien y da su acceso.
-- · `pilot_only`: solo las personas invitadas (por correo) compran, consiguen
--   productos gratuitos o se hacen creadoras. El catálogo sigue siendo público.
-- · Los dos están apagados al aplicar la migración: nada cambia hasta que el
--   admin los encienda. `CHECKOUT_ENABLED` sigue mandando por encima: el panel
--   puede cerrar las ventas, pero no abrirlas si esa variable no está.
-- · Lo comprueba la base de datos con disparadores, así que ninguna vía
--   (otra pestaña, una cotización anterior) se lo salta.

alter table public.platform_settings
  add column sales_paused boolean not null default false,
  add column pilot_only boolean not null default false;
comment on column public.platform_settings.sales_paused is
  'Ventas nuevas detenidas por el admin (GTM-05). El motivo queda en la auditoría.';
comment on column public.platform_settings.pilot_only is
  'Solo compran, consiguen gratis o se hacen creadoras las personas de pilot_invites.';

create table public.pilot_invites (
  email text primary key
    check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  -- Además de comprar, puede hacerse creadora.
  as_creator boolean not null default false,
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index pilot_invites_invited_by_idx on public.pilot_invites (invited_by);
alter table public.pilot_invites enable row level security;
revoke all on public.pilot_invites from anon, authenticated;
comment on table public.pilot_invites is
  'Correos invitados al piloto (TST-05). Solo se leen y cambian con las funciones del admin.';

-- ---------------------------------------------------------------------------
-- Comprobaciones
-- ---------------------------------------------------------------------------
-- ¿Puede esta persona participar? Sin piloto, todas. El equipo interno, siempre.
create function public.pilot_allows(who uuid, as_creator boolean default false) returns boolean
language sql stable security definer set search_path = '' as $$
  select not coalesce((select s.pilot_only from public.platform_settings s where s.id), false)
      or exists (select 1 from public.profiles p where p.id = who and p.role = 'admin')
      or exists (select 1 from public.staff_roles r
                  where r.user_id = who and (r.expires_at is null or r.expires_at > now()))
      or exists (select 1 from auth.users u join public.pilot_invites i on i.email = lower(u.email)
                  where u.id = who and u.email_confirmed_at is not null
                    and (i.as_creator or not pilot_allows.as_creator))
$$;

-- Qué ve quien mira un producto: 'open', 'paused' (ventas detenidas) o
-- 'invite' (piloto y no está invitada). Lo gratuito no depende de la parada.
create function public.my_purchase_gate(paid boolean) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when paid and coalesce((select s.sales_paused from public.platform_settings s where s.id), false) then 'paused'
    when not public.pilot_allows((select auth.uid())) then 'invite'
    else 'open'
  end
$$;

create function public.my_creator_gate() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.pilot_allows((select auth.uid()), true)
$$;

-- Cotizaciones y pedidos nuevos.
create function public.sales_gate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select s.sales_paused from public.platform_settings s where s.id) then
    raise exception 'Las ventas están detenidas en este momento' using errcode = '22023';
  end if;
  if not public.pilot_allows(new.buyer_id) then
    raise exception 'Las compras están abiertas solo para personas invitadas' using errcode = '22023';
  end if;
  return new;
end;
$$;
create trigger checkout_quotes_sales_gate before insert on public.checkout_quotes
  for each row execute function public.sales_gate();
create trigger orders_sales_gate before insert on public.orders
  for each row execute function public.sales_gate();

-- «Conseguir gratis». Un acceso con pedido viene de un pago ya hecho: siempre pasa.
create function public.entitlements_pilot_gate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.order_id is null and new.buyer_id = (select auth.uid()) and not public.pilot_allows(new.buyer_id) then
    raise exception 'De momento, solo para personas invitadas' using errcode = '22023';
  end if;
  return new;
end;
$$;
create trigger entitlements_pilot_gate before insert on public.entitlements
  for each row execute function public.entitlements_pilot_gate();

-- Hacerse creador. Quien ya lo era sigue siéndolo.
create function public.profiles_pilot_gate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.id = (select auth.uid()) and not public.pilot_allows(new.id, true) then
    raise exception 'De momento, solo para creadores invitados' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_pilot_gate before update of role on public.profiles
  for each row when (old.role = 'buyer' and new.role = 'creator')
  execute function public.profiles_pilot_gate();

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
create function public.admin_set_sales_paused(paused boolean, reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if char_length(btrim(coalesce(reason, ''))) < 10 then
    raise exception 'Explica el motivo (al menos 10 caracteres)' using errcode = '22023';
  end if;
  update public.platform_settings set sales_paused = paused where id;
  perform public.audit(case when paused then 'sales.paused' else 'sales.resumed' end,
                       'platform_settings', 'true', jsonb_build_object('reason', left(btrim(reason), 500)));
end;
$$;

create function public.admin_set_pilot_only(enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.platform_settings set pilot_only = enabled where id;
  perform public.audit('pilot.mode', 'platform_settings', 'true', jsonb_build_object('enabled', enabled));
end;
$$;

-- Invita hasta 100 correos de una vez. Repetir uno cambia si puede ser creador.
-- La auditoría guarda cuántos, no los correos.
create function public.admin_invite_pilot(emails text[], creators boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_admin();
  n integer;
begin
  if coalesce(cardinality(emails), 0) not between 1 and 100 then
    raise exception 'Escribe entre 1 y 100 correos' using errcode = '22023';
  end if;
  insert into public.pilot_invites (email, as_creator, invited_by)
  select distinct lower(btrim(e)), coalesce(creators, false), me from unnest(emails) e
  on conflict (email) do update set as_creator = excluded.as_creator;
  get diagnostics n = row_count;
  perform public.audit('pilot.invite', 'pilot_invites', null,
                       jsonb_build_object('count', n, 'as_creator', coalesce(creators, false)));
  return n;
end;
$$;

-- Retirar una invitación no quita lo que la persona ya tenga.
create function public.admin_remove_pilot_invite(target text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  delete from public.pilot_invites where email = lower(btrim(target));
  if found then
    perform public.audit('pilot.invite_removed', 'pilot_invites', null, '{}'::jsonb);
  end if;
end;
$$;

create function public.admin_list_pilot_invites()
returns table (email text, as_creator boolean, created_at timestamptz, username text, is_creator boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select i.email, i.as_creator, i.created_at, p.username, coalesce(p.role = 'creator', false)
      from public.pilot_invites i
      left join auth.users u on lower(u.email) = i.email
      left join public.profiles p on p.id = u.id and p.closed_at is null
     order by i.created_at desc, i.email
     limit 1000;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
revoke execute on function
  public.pilot_allows(uuid, boolean), public.my_purchase_gate(boolean), public.my_creator_gate(),
  public.sales_gate(), public.entitlements_pilot_gate(), public.profiles_pilot_gate(),
  public.admin_set_sales_paused(boolean, text), public.admin_set_pilot_only(boolean),
  public.admin_invite_pilot(text[], boolean), public.admin_remove_pilot_invite(text),
  public.admin_list_pilot_invites()
  from public, anon, authenticated;
grant execute on function public.my_purchase_gate(boolean) to anon, authenticated;
grant execute on function
  public.my_creator_gate(),
  public.admin_set_sales_paused(boolean, text), public.admin_set_pilot_only(boolean),
  public.admin_invite_pilot(text[], boolean), public.admin_remove_pilot_invite(text),
  public.admin_list_pilot_invites()
  to authenticated;
