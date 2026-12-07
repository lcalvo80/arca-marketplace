-- Fase 2 · Esquema inicial de Arca.
-- Importes en céntimos (enteros) y comisiones en puntos básicos (1 % = 100 bps).

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('buyer', 'creator', 'admin');
create type public.license_type as enum ('personal', 'commercial');
create type public.artifact_status as enum ('draft', 'pending_review', 'approved', 'rejected', 'archived');
create type public.media_type as enum ('image', 'video');
create type public.order_status as enum ('pending', 'paid', 'refunded', 'failed');
create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');
create type public.currency_code as enum ('EUR', 'USD');

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Perfiles (1 por usuario de auth)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text check (char_length(display_name) <= 80),
  avatar_url text,
  bio text check (char_length(bio) <= 500),
  website text check (website is null or website ~* '^https?://'),
  social_links jsonb not null default '{}'::jsonb check (jsonb_typeof(social_links) = 'object'),
  role public.user_role not null default 'buyer',
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  stripe_account_id text unique,
  payouts_enabled boolean not null default false,
  charges_enabled boolean not null default false,
  custom_fee_bps integer check (custom_fee_bps between 0 and 10000),
  is_founding_creator boolean not null default false,
  creator_since timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'Perfil público de cada usuario. Los campos de cobro y comisión solo se leen desde el servidor.';

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ¿Es admin quien hace la petición? (security definer para no depender de RLS)
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  )
$$;

create function public.is_creator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role in ('creator', 'admin')
  )
$$;

-- Crea el perfil (rol buyer) al registrarse. El username sale del nombre o del email.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  base text;
  candidate text;
begin
  base := lower(coalesce(
    new.raw_user_meta_data ->> 'user_name',
    new.raw_user_meta_data ->> 'preferred_username',
    split_part(coalesce(new.email, ''), '@', 1)
  ));
  base := regexp_replace(extensions.unaccent('extensions.unaccent'::regdictionary, base), '[^a-z0-9_]', '', 'g');
  base := left(base, 24);
  if char_length(base) < 3 then
    base := 'user' || base;
  end if;

  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := base || '_' || lpad((floor(random() * 10000))::int::text, 4, '0');
  end loop;

  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    candidate,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 80),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Ajustes de la plataforma (una sola fila)
-- ---------------------------------------------------------------------------
create table public.platform_settings (
  id boolean primary key default true check (id),
  default_fee_bps integer not null default 1500 check (default_fee_bps between 0 and 10000),
  founding_fee_bps integer not null default 0 check (founding_fee_bps between 0 and 10000),
  founding_creator_limit integer not null default 50 check (founding_creator_limit >= 0),
  founding_period_days integer not null default 90 check (founding_period_days >= 0),
  founding_until timestamptz,
  updated_at timestamptz not null default now()
);
comment on column public.platform_settings.founding_until is 'Fecha límite para entrar como Creador Fundador (null = sin límite de fecha).';
insert into public.platform_settings (id) values (true);

create trigger platform_settings_updated_at before update on public.platform_settings
  for each row execute function public.set_updated_at();

-- «Hazte creador»: buyer -> creator. Marca Creador Fundador si quedan plazas.
create function public.become_creator() returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles;
  s public.platform_settings;
  founders integer;
begin
  select * into me from public.profiles where id = (select auth.uid()) for update;
  if me.id is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if me.role <> 'buyer' then
    return me;
  end if;

  select * into s from public.platform_settings where id;
  select count(*) into founders from public.profiles where is_founding_creator;

  update public.profiles
     set role = 'creator',
         creator_since = now(),
         is_founding_creator = founders < s.founding_creator_limit
                               and (s.founding_until is null or now() < s.founding_until)
   where id = me.id
  returning * into me;
  return me;
end;
$$;

-- ---------------------------------------------------------------------------
-- Categorías
-- ---------------------------------------------------------------------------
create table public.categories (
  id smallint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name_es text not null,
  name_en text not null,
  icon text,
  sort_order smallint not null default 0
);

-- ---------------------------------------------------------------------------
-- Artefactos
-- ---------------------------------------------------------------------------
create table public.artifacts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title text not null check (char_length(title) between 3 and 80),
  tagline text check (char_length(tagline) <= 140),
  description_md text check (char_length(description_md) <= 20000),
  category_id smallint references public.categories (id) on delete set null,
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  price_cents integer not null default 0 check (price_cents >= 0 and price_cents <= 100000000),
  currency public.currency_code not null default 'EUR',
  license_type public.license_type not null default 'personal',
  requirements_md text check (char_length(requirements_md) <= 5000),
  status public.artifact_status not null default 'draft',
  rejection_reason text,
  cover_path text,
  demo_path text,
  claude_share_url text check (claude_share_url is null or claude_share_url ~* '^https://'),
  search_vector tsvector,
  rating_avg numeric(3, 2) not null default 0,
  rating_count integer not null default 0,
  sales_count integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index artifacts_creator_idx on public.artifacts (creator_id);
create index artifacts_category_idx on public.artifacts (category_id) where status = 'approved';
create index artifacts_published_idx on public.artifacts (published_at desc) where status = 'approved';
create index artifacts_search_idx on public.artifacts using gin (search_vector);
create index artifacts_title_trgm_idx on public.artifacts using gin (title extensions.gin_trgm_ops);
create index artifacts_tags_idx on public.artifacts using gin (tags);

create trigger artifacts_updated_at before update on public.artifacts
  for each row execute function public.set_updated_at();

-- Vector de búsqueda: título (A), subtítulo y etiquetas (B), descripción (C). Sin acentos.
create function public.artifacts_search_vector() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.search_vector :=
    setweight(to_tsvector('simple', extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(new.title, ''))), 'A') ||
    setweight(to_tsvector('simple', extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(new.tagline, '') || ' ' || array_to_string(new.tags, ' '))), 'B') ||
    setweight(to_tsvector('simple', extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(new.description_md, ''))), 'C');
  return new;
end;
$$;

create trigger artifacts_search before insert or update of title, tagline, tags, description_md on public.artifacts
  for each row execute function public.artifacts_search_vector();

-- Reglas de estado: el creador solo puede pasar a draft, pending_review o archived.
-- Aprobar o rechazar es cosa del admin (o del servidor con service_role).
create function public.artifacts_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  privileged boolean := (select auth.role()) = 'service_role' or public.is_admin()
                        or current_user in ('postgres', 'supabase_admin');
begin
  if not privileged then
    if tg_op = 'INSERT' and new.status not in ('draft', 'pending_review') then
      raise exception 'Estado no permitido: %', new.status using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and new.status is distinct from old.status
       and new.status not in ('draft', 'pending_review', 'archived') then
      raise exception 'Estado no permitido: %', new.status using errcode = '42501';
    end if;
    -- El motivo de rechazo lo escribe el admin; al cambiar de estado se borra.
    if tg_op = 'UPDATE' then
      new.rejection_reason := case when new.status is distinct from old.status then null
                                   else old.rejection_reason end;
    elsif tg_op = 'INSERT' then
      new.rejection_reason := null;
    end if;
  end if;

  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

create trigger artifacts_guard before insert or update on public.artifacts
  for each row execute function public.artifacts_guard();

-- ¿Puede quien pregunta ver este artefacto? (aprobado, suyo o admin)
create function public.can_view_artifact(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.artifacts a
     where a.id = target
       and (a.status = 'approved' or a.creator_id = (select auth.uid()) or public.is_admin())
  )
$$;

create function public.owns_artifact(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.artifacts a where a.id = target and a.creator_id = (select auth.uid())
  )
$$;

-- ---------------------------------------------------------------------------
-- Versiones y medios
-- ---------------------------------------------------------------------------
create table public.artifact_versions (
  id uuid primary key default gen_random_uuid(),
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  version text not null check (version ~ '^\d+\.\d+\.\d+$'),
  file_path text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 20971520),
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  changelog_md text check (char_length(changelog_md) <= 5000),
  instructions_md text check (char_length(instructions_md) <= 20000),
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  unique (artifact_id, version)
);
create unique index artifact_versions_one_current on public.artifact_versions (artifact_id) where is_current;

create table public.artifact_media (
  id uuid primary key default gen_random_uuid(),
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  type public.media_type not null default 'image',
  path text not null,
  alt text not null default '' check (char_length(alt) <= 200),
  sort_order smallint not null default 0
);
create index artifact_media_artifact_idx on public.artifact_media (artifact_id, sort_order);

-- ---------------------------------------------------------------------------
-- Pedidos y accesos
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  artifact_id uuid not null references public.artifacts (id) on delete restrict,
  amount_cents integer not null check (amount_cents >= 0),
  platform_fee_cents integer not null default 0 check (platform_fee_cents >= 0),
  tax_cents integer not null default 0 check (tax_cents >= 0),
  currency public.currency_code not null default 'EUR',
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  status public.order_status not null default 'pending',
  withdrawal_waiver_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  check (platform_fee_cents <= amount_cents)
);
create index orders_buyer_idx on public.orders (buyer_id, created_at desc);
create index orders_artifact_idx on public.orders (artifact_id, created_at desc);

-- Fuente de verdad de quién tiene acceso a qué.
create table public.entitlements (
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  artifact_id uuid not null references public.artifacts (id) on delete restrict,
  order_id uuid references public.orders (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (buyer_id, artifact_id)
);
create index entitlements_artifact_idx on public.entitlements (artifact_id);

create function public.has_entitlement(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.entitlements e
     where e.artifact_id = target and e.buyer_id = (select auth.uid())
  )
$$;

-- «Conseguir gratis»: acceso directo a un artefacto aprobado de precio 0.
create function public.claim_free_artifact(target uuid) returns public.entitlements
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  result public.entitlements;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.artifacts where id = target and status = 'approved' and price_cents = 0
  ) then
    raise exception 'El artefacto no es gratuito o no está publicado' using errcode = '22023';
  end if;

  insert into public.entitlements (buyer_id, artifact_id) values (me, target)
  on conflict (buyer_id, artifact_id) do nothing;

  select * into result from public.entitlements where buyer_id = me and artifact_id = target;
  return result;
end;
$$;

-- ---------------------------------------------------------------------------
-- Valoraciones, favoritos, reportes y descargas
-- ---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text check (char_length(body) <= 2000),
  created_at timestamptz not null default now(),
  unique (artifact_id, buyer_id)
);

-- Mantiene rating_avg y rating_count del artefacto.
create function public.refresh_artifact_rating() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  target uuid := coalesce(new.artifact_id, old.artifact_id);
begin
  update public.artifacts a
     set rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where artifact_id = target), 0),
         rating_count = (select count(*) from public.reviews where artifact_id = target)
   where a.id = target;
  return null;
end;
$$;

create trigger reviews_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_artifact_rating();

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artifact_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  reason text not null check (reason in ('malware', 'copyright', 'inappropriate', 'broken', 'other')),
  details text check (char_length(details) <= 2000),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.downloads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  artifact_version_id uuid not null references public.artifact_versions (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index downloads_user_recent_idx on public.downloads (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Lista de espera y auditoría
-- ---------------------------------------------------------------------------
create table public.waitlist (
  email text primary key check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  role_interest text check (role_interest in ('buyer', 'creator', 'both')),
  source text check (char_length(source) <= 100),
  utm jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_entity_idx on public.audit_log (entity, entity_id, created_at desc);
