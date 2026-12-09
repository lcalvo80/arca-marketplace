-- V7 (V2.0): ajustes de cuenta, exportación, cierre y suspensión (IAM-02, IAM-06).
--
-- · Estados de cuenta: activa, suspendida (blocked_at, con motivo) o cerrada
--   (closed_at). Una cuenta suspendida o cerrada no vende; sus compradores
--   conservan lo que ya tienen.
-- · Preferencias: idioma y consentimientos de correo (novedades de versiones
--   y comunicaciones comerciales, apagadas por defecto).
-- · Exportación: solo los datos de la propia persona, nunca de terceros.
-- · Cierre: anonimiza el perfil público, retira de la venta lo que vendía y
--   conserva pedidos, facturas y registros con obligación legal.

-- 1. Perfil -------------------------------------------------------------------

alter table public.profiles
  add column locale text not null default 'es' check (locale in ('es', 'en')),
  add column suspension_reason text check (char_length(suspension_reason) <= 1000),
  add column closed_at timestamptz;
comment on column public.profiles.suspension_reason is 'Motivo de la suspensión, visible para la persona afectada.';
comment on column public.profiles.closed_at is 'Cuenta cerrada por su titular: perfil anonimizado, sin acceso.';
grant update (locale) on public.profiles to authenticated;

alter table public.email_prefs
  add column product_updates boolean not null default true,
  add column marketing boolean not null default false,
  add column marketing_consent_at timestamptz;
grant insert (product_updates, marketing) on public.email_prefs to authenticated;
grant update (product_updates, marketing) on public.email_prefs to authenticated;

-- Fecha de consentimiento comercial: la pone la base de datos, no el cliente.
create function public.email_prefs_consent() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.marketing and (tg_op = 'INSERT' or not old.marketing) then
    new.marketing_consent_at := now();
  elsif not new.marketing then
    new.marketing_consent_at := null;
  end if;
  return new;
end;
$$;
create trigger email_prefs_consent before insert or update of marketing on public.email_prefs
  for each row execute function public.email_prefs_consent();

-- Una cuenta cerrada no se edita.
create function public.profiles_closed_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.closed_at is not null and (select auth.role()) = 'authenticated' then
    raise exception 'Esta cuenta está cerrada' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_closed_guard before update on public.profiles
  for each row execute function public.profiles_closed_guard();

-- 2. Mi cuenta --------------------------------------------------------------------

create function public.my_account()
returns table (
  id uuid, email text, username text, display_name text, bio text, website text,
  country text, locale text, role public.user_role, created_at timestamptz,
  blocked_at timestamptz, suspension_reason text, closed_at timestamptz,
  weekly_summary boolean, product_updates boolean, marketing boolean
)
language sql stable security definer set search_path = '' as $$
  select p.id, u.email::text, p.username, p.display_name, p.bio, p.website,
         p.country, p.locale, p.role, p.created_at,
         p.blocked_at, p.suspension_reason, p.closed_at,
         coalesce(ep.weekly_summary, true), coalesce(ep.product_updates, true), coalesce(ep.marketing, false)
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.email_prefs ep on ep.user_id = p.id
   where p.id = (select auth.uid())
$$;

-- Exportación (IAM-02): lo que Arca guarda de la persona con sesión. De sus
-- ventas solo van importes y fechas, nunca quién compró.
create function public.my_data_export() returns jsonb
language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as id)
  select jsonb_build_object(
    'exported_at', now(),
    'account', (
      select jsonb_build_object(
        'id', p.id, 'email', u.email, 'username', p.username, 'display_name', p.display_name,
        'bio', p.bio, 'website', p.website, 'social_links', p.social_links, 'country', p.country,
        'locale', p.locale, 'role', p.role, 'created_at', p.created_at,
        'creator_since', p.creator_since, 'creator_agreement_at', p.creator_agreement_at,
        'suspended_at', p.blocked_at, 'suspension_reason', p.suspension_reason)
        from public.profiles p join auth.users u on u.id = p.id
       where p.id = (select id from me)),
    'email_preferences', (
      select to_jsonb(ep) - 'user_id' from public.email_prefs ep where ep.user_id = (select id from me)),
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', o.id, 'artifact', a.title, 'amount_cents', o.amount_cents, 'tax_cents', o.tax_cents,
               'currency', o.currency, 'status', o.status, 'created_at', o.created_at,
               'withdrawal_waiver_accepted_at', o.withdrawal_waiver_accepted_at)
             order by o.created_at)
        from public.orders o join public.artifacts a on a.id = o.artifact_id
       where o.buyer_id = (select id from me)), '[]'::jsonb),
    'library', coalesce((
      select jsonb_agg(jsonb_build_object('artifact', a.title, 'slug', a.slug, 'granted_at', e.granted_at)
             order by e.granted_at)
        from public.entitlements e join public.artifacts a on a.id = e.artifact_id
       where e.buyer_id = (select id from me)), '[]'::jsonb),
    'downloads', coalesce((
      select jsonb_agg(jsonb_build_object('artifact', a.title, 'version', v.version, 'at', d.created_at)
             order by d.created_at)
        from public.downloads d
        join public.artifact_versions v on v.id = d.artifact_version_id
        join public.artifacts a on a.id = v.artifact_id
       where d.user_id = (select id from me)), '[]'::jsonb),
    'install_reports', coalesce((
      select jsonb_agg(jsonb_build_object('artifact', a.title, 'version', v.version, 'result', r.result,
                                          'updated_at', r.updated_at))
        from public.install_reports r
        join public.artifact_versions v on v.id = r.version_id
        join public.artifacts a on a.id = r.artifact_id
       where r.user_id = (select id from me)), '[]'::jsonb),
    'reviews', coalesce((
      select jsonb_agg(jsonb_build_object('artifact', a.title, 'rating', rv.rating, 'body', rv.body,
                                          'created_at', rv.created_at))
        from public.reviews rv join public.artifacts a on a.id = rv.artifact_id
       where rv.buyer_id = (select id from me)), '[]'::jsonb),
    'favorites', coalesce((
      select jsonb_agg(jsonb_build_object('artifact', a.title, 'created_at', f.created_at))
        from public.favorites f join public.artifacts a on a.id = f.artifact_id
       where f.user_id = (select id from me)), '[]'::jsonb),
    'version_alerts', coalesce((
      select jsonb_agg(jsonb_build_object('artifact', a.title, 'created_at', va.created_at))
        from public.version_alerts va join public.artifacts a on a.id = va.artifact_id
       where va.user_id = (select id from me)), '[]'::jsonb),
    'reports_sent', coalesce((
      select jsonb_agg(jsonb_build_object('artifact', a.title, 'reason', rp.reason, 'details', rp.details,
                                          'status', rp.status, 'created_at', rp.created_at))
        from public.reports rp join public.artifacts a on a.id = rp.artifact_id
       where rp.reporter_id = (select id from me)), '[]'::jsonb),
    'artifacts_created', coalesce((
      select jsonb_agg(jsonb_build_object('title', a.title, 'slug', a.slug, 'status', a.status,
                                          'price_cents', a.price_cents, 'created_at', a.created_at))
        from public.artifacts a where a.creator_id = (select id from me)), '[]'::jsonb),
    'sales', coalesce((
      select jsonb_agg(jsonb_build_object('artifact', a.title, 'amount_cents', o.amount_cents,
                                          'platform_fee_cents', o.platform_fee_cents, 'currency', o.currency,
                                          'status', o.status, 'created_at', o.created_at)
             order by o.created_at)
        from public.orders o join public.artifacts a on a.id = o.artifact_id
       where a.creator_id = (select id from me)), '[]'::jsonb)
  )
  where (select id from me) is not null
$$;

-- 3. Cierre (IAM-06) ----------------------------------------------------------------
-- Lo pide la propia persona. Los pedidos, facturas, descargas y auditoría se
-- conservan por obligación legal; el perfil público se anonimiza y lo que
-- vendía deja de venderse (quien lo compró lo conserva). El acceso se corta
-- desde el servidor, bloqueando el inicio de sesión.
create function public.close_my_account() returns void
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
              where (o.buyer_id = me or a.creator_id = me) and o.status = 'pending') then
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

-- 4. Suspensión desde el admin (IAM-06) ------------------------------------------------

create function public.admin_set_suspension(target uuid, suspended boolean, reason text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_admin();
  p public.profiles;
begin
  select * into p from public.profiles where id = target for update;
  if p.id is null then
    raise exception 'Usuario no encontrado' using errcode = 'P0002';
  end if;
  if suspended and (p.role = 'admin' or p.id = me) then
    raise exception 'No se puede suspender a un admin' using errcode = '22023';
  end if;
  if suspended and char_length(coalesce(trim(reason), '')) < 10 then
    raise exception 'Explica el motivo de la suspensión (al menos 10 caracteres)' using errcode = '22023';
  end if;
  update public.profiles
     set blocked_at = case when suspended then coalesce(blocked_at, now()) else null end,
         suspension_reason = case when suspended then trim(reason) else null end
   where id = target;
  perform public.audit(case when suspended then 'user.suspend' else 'user.reinstate' end,
                       'profile', target::text,
                       jsonb_build_object('reason', case when suspended then trim(reason) end,
                                          'previously_suspended', p.blocked_at is not null));
end;
$$;

-- La comisión sigue en admin_update_user; la suspensión pasa a admin_set_suspension (con motivo).
create or replace function public.admin_update_user(target uuid, fee_bps integer, blocked boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_admin();
  p public.profiles;
begin
  if fee_bps is not null and (fee_bps < 0 or fee_bps > 10000) then
    raise exception 'La comisión va de 0 a 10000 puntos básicos' using errcode = '22023';
  end if;
  select * into p from public.profiles where id = target for update;
  if p.id is null then
    raise exception 'Usuario no encontrado' using errcode = 'P0002';
  end if;
  if blocked is distinct from (p.blocked_at is not null) then
    raise exception 'La suspensión se cambia con su motivo' using errcode = '22023';
  end if;
  update public.profiles set custom_fee_bps = fee_bps where id = target;
  perform public.audit('user.update', 'profile', target::text,
                       jsonb_build_object('fee_bps', fee_bps, 'previous_fee_bps', p.custom_fee_bps));
end;
$$;

-- 5. Quien está suspendido o cerró su cuenta no vende ----------------------------------

create function public.seller_active(creator uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                  where p.id = creator and p.blocked_at is null and p.closed_at is null)
$$;

create or replace function public.artifact_purchasable(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.artifacts a join public.profiles p on p.id = a.creator_id
     where a.id = target and a.status = 'approved' and a.price_cents > 0
       and p.stripe_account_id is not null and p.charges_enabled
       and p.blocked_at is null and p.closed_at is null
  )
  and (
    not (select compat_required_for_sale from public.platform_settings)
    or public.artifact_has_valid_compat(target)
  )
$$;

create function public.orders_seller_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.seller_active((select a.creator_id from public.artifacts a where a.id = new.artifact_id)) then
    raise exception 'Este producto no está a la venta ahora mismo' using errcode = '22023';
  end if;
  return new;
end;
$$;
create trigger orders_seller_guard before insert on public.orders
  for each row execute function public.orders_seller_guard();

create or replace function public.claim_free_artifact(target uuid) returns public.entitlements
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  result public.entitlements;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.artifacts a
     where a.id = target and a.status = 'approved' and a.price_cents = 0
       and public.seller_active(a.creator_id)
  ) then
    raise exception 'El artefacto no es gratuito o no está publicado' using errcode = '22023';
  end if;

  insert into public.entitlements (buyer_id, artifact_id) values (me, target)
  on conflict (buyer_id, artifact_id) do nothing;

  select * into result from public.entitlements where buyer_id = me and artifact_id = target;
  return result;
end;
$$;

-- El admin ve también el motivo y si la cuenta está cerrada.
drop function public.admin_list_users(text, integer);
create function public.admin_list_users(search text default null, max_count integer default 100)
returns table (
  id uuid, username text, display_name text, role public.user_role, custom_fee_bps integer,
  blocked_at timestamptz, is_founding_creator boolean, creator_since timestamptz,
  creator_agreement_at timestamptz, created_at timestamptz, artifact_count bigint,
  suspension_reason text, closed_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select p.id, p.username, p.display_name, p.role, p.custom_fee_bps, p.blocked_at,
           p.is_founding_creator, p.creator_since, p.creator_agreement_at, p.created_at,
           (select count(*) from public.artifacts a where a.creator_id = p.id),
           p.suspension_reason, p.closed_at
      from public.profiles p
     where search is null or search = ''
        or p.username ilike '%' || search || '%' or p.display_name ilike '%' || search || '%'
     order by (p.role = 'buyer'), p.created_at desc
     limit least(greatest(coalesce(max_count, 100), 1), 500);
end;
$$;

-- Los avisos de versión respetan la preferencia general y las cuentas cerradas.
create or replace function public.version_alert_recipients(target uuid)
returns table (email text)
language sql stable security definer set search_path = '' as $$
  select u.email::text
  from public.version_alerts va
  join public.profiles p on p.id = va.user_id and p.blocked_at is null and p.closed_at is null
  join auth.users u on u.id = va.user_id
  left join public.email_prefs ep on ep.user_id = va.user_id
  where va.artifact_id = target and u.email is not null
    and coalesce(ep.product_updates, true);
$$;

revoke execute on function public.my_account(), public.my_data_export(), public.close_my_account(),
  public.admin_set_suspension(uuid, boolean, text), public.seller_active(uuid),
  public.admin_list_users(text, integer)
  from public, anon;
grant execute on function public.my_account(), public.my_data_export(), public.close_my_account(),
  public.admin_set_suspension(uuid, boolean, text), public.admin_list_users(text, integer)
  to authenticated;
