-- C27 · T28 (D07): encuesta corta y voluntaria tras apuntarse a la lista de espera.
--
-- Qué tipo de herramientas busca la gente y cuánto pagaría por una. Es anónima:
-- no se guarda el correo ni nada que identifique a quien responde, para que las
-- respuestas no se puedan unir a la lista de espera. Cualquiera puede responder
-- (con límite de envíos en el servidor) y nadie la lee desde la web salvo el
-- admin, y solo en agregado con waitlist_survey_summary().

create table public.waitlist_survey (
  id bigint generated always as identity primary key,
  role_interest text not null check (role_interest in ('buyer', 'creator', 'both')),
  -- Las siete categorías del catálogo inicial (PRO-04).
  categories text[] not null default '{}' check (
    categories <@ array['productividad', 'negocios', 'automatizacion', 'educacion',
                        'diseno', 'desarrollo', 'utilidades']::text[]
    and cardinality(categories) <= 7
  ),
  price_band text not null check (price_band in ('gratis', 'hasta_5', '5_15', '15_30', 'mas_30')),
  comment text check (char_length(comment) <= 500),
  source text check (char_length(source) <= 100),
  created_at timestamptz not null default now()
);

alter table public.waitlist_survey enable row level security;
revoke all on public.waitlist_survey from anon, authenticated;
grant insert (role_interest, categories, price_band, comment, source)
  on public.waitlist_survey to anon, authenticated;

create policy "Responder la encuesta de la lista de espera" on public.waitlist_survey
  for insert to anon, authenticated with check (true);

-- Resumen para el admin: recuentos por rol, precio y categoría, y los últimos
-- comentarios (sin nada que identifique a quien los escribió).
create function public.waitlist_survey_summary() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'total', (select count(*) from public.waitlist_survey),
    'roles', coalesce((select jsonb_object_agg(role_interest, n) from (
       select role_interest, count(*) as n from public.waitlist_survey group by role_interest) r), '{}'::jsonb),
    'prices', coalesce((select jsonb_object_agg(price_band, n) from (
       select price_band, count(*) as n from public.waitlist_survey group by price_band) p), '{}'::jsonb),
    'categories', coalesce((select jsonb_object_agg(category, n) from (
       select c as category, count(*) as n
         from public.waitlist_survey s, unnest(s.categories) as c group by c) k), '{}'::jsonb),
    'comments', coalesce((select jsonb_agg(jsonb_build_object('comment', comment, 'created_at', created_at)
                                           order by created_at desc) from (
       select comment, created_at from public.waitlist_survey
        where comment is not null and btrim(comment) <> ''
        order by created_at desc limit 30) m), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.waitlist_survey_summary() from public;
grant execute on function public.waitlist_survey_summary() to authenticated;
