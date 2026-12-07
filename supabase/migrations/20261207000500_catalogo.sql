-- Fase 3 · Catálogo: destacados, búsqueda con filtros y creadores destacados.
-- Las funciones son SECURITY INVOKER: las reglas de acceso (RLS) se aplican igual
-- que en una consulta normal, y además solo devuelven artefactos aprobados.

-- Destacados: los marca el admin (Fase 4). Nadie más puede cambiarlo.
alter table public.artifacts add column featured boolean not null default false;
create index artifacts_featured_idx on public.artifacts (featured) where status = 'approved' and featured;
create index artifacts_sales_idx on public.artifacts (sales_count desc) where status = 'approved';

-- Convierte lo que escribe el usuario en una búsqueda por prefijos sin acentos:
-- «plani semana» -> 'plani':* & 'semana':*. Devuelve null si no queda ninguna palabra.
create function public.catalog_tsquery(raw text) returns tsquery
language plpgsql immutable set search_path = '' as $$
declare
  words text[];
begin
  if raw is null then
    return null;
  end if;
  words := array(
    select w
      from regexp_split_to_table(
        regexp_replace(
          extensions.unaccent('extensions.unaccent'::regdictionary, lower(left(raw, 100))),
          '[^a-z0-9]+', ' ', 'g'),
        ' ') as w
     where w <> ''
     limit 8
  );
  if cardinality(words) = 0 then
    return null;
  end if;
  return to_tsquery('simple', array_to_string(
    array(select quote_literal(w) || ':*' from unnest(words) as w), ' & '));
end;
$$;

create function public.search_artifacts(
  q text default null,
  category text default null,
  price text default 'all',
  min_rating numeric default null,
  license public.license_type default null,
  sort text default 'relevance',
  featured_only boolean default false,
  creator text default null,
  page_size integer default 24,
  page_offset integer default 0
)
returns table (
  id uuid,
  slug text,
  title text,
  tagline text,
  price_cents integer,
  currency public.currency_code,
  license_type public.license_type,
  cover_path text,
  rating_avg numeric,
  rating_count integer,
  sales_count integer,
  published_at timestamptz,
  category_slug text,
  category_name text,
  creator_username text,
  creator_name text,
  total_count bigint
)
language plpgsql stable set search_path = '' as $$
declare
  tsq tsquery := public.catalog_tsquery(q);
  lim integer := least(greatest(coalesce(page_size, 24), 1), 48);
  off integer := least(greatest(coalesce(page_offset, 0), 0), 10000);
begin
  if price not in ('all', 'free', 'paid') then
    raise exception 'Filtro de precio no válido' using errcode = '22023';
  end if;
  if sort not in ('relevance', 'new', 'popular', 'rating', 'price_asc', 'price_desc') then
    raise exception 'Orden no válido' using errcode = '22023';
  end if;

  return query
  select a.id, a.slug, a.title, a.tagline, a.price_cents, a.currency, a.license_type, a.cover_path,
         a.rating_avg, a.rating_count, a.sales_count, a.published_at,
         c.slug, c.name_es, p.username, coalesce(p.display_name, p.username),
         count(*) over ()
    from public.artifacts a
    join public.profiles p on p.id = a.creator_id
    left join public.categories c on c.id = a.category_id
   where a.status = 'approved'
     and (tsq is null or a.search_vector @@ tsq)
     and (category is null or c.slug = category)
     and (price = 'all' or (price = 'free') = (a.price_cents = 0))
     and (min_rating is null or a.rating_avg >= min_rating)
     and (license is null or a.license_type = license)
     and (not featured_only or a.featured)
     and (creator is null or p.username = creator)
   order by
     case when sort = 'relevance' and tsq is not null then ts_rank(a.search_vector, tsq) end desc nulls last,
     case when sort = 'relevance' then a.featured end desc,
     case when sort = 'price_asc' then a.price_cents end asc,
     case when sort = 'price_desc' then a.price_cents end desc,
     case when sort = 'rating' then a.rating_avg end desc,
     case when sort in ('popular', 'relevance') then a.sales_count end desc,
     a.published_at desc nulls last,
     a.id
   limit lim offset off;
end;
$$;

-- Creadores con al menos un artefacto aprobado, ordenados por ventas y catálogo.
create function public.featured_creators(max_count integer default 6)
returns table (
  username text,
  display_name text,
  avatar_url text,
  bio text,
  is_founding_creator boolean,
  artifact_count bigint,
  sales_total bigint
)
language sql stable set search_path = '' as $$
  select p.username, coalesce(p.display_name, p.username), p.avatar_url, p.bio, p.is_founding_creator,
         count(a.id), coalesce(sum(a.sales_count), 0)
    from public.profiles p
    join public.artifacts a on a.creator_id = p.id and a.status = 'approved'
   group by p.id
   order by coalesce(sum(a.sales_count), 0) desc, count(a.id) desc, p.username
   limit least(greatest(coalesce(max_count, 6), 1), 24)
$$;

grant execute on function public.catalog_tsquery(text) to anon, authenticated;
grant execute on function public.search_artifacts(text, text, text, numeric, public.license_type, text, boolean, text, integer, integer)
  to anon, authenticated;
grant execute on function public.featured_creators(integer) to anon, authenticated;
