-- Pruebas del catálogo: búsqueda, filtros, orden y creadores destacados.
begin;

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then
    raise exception 'FALLO: %', msg;
  end if;
end;
$$;

-- Un borrador no debe aparecer nunca, ni siquiera a su creadora.
insert into public.artifacts (creator_id, slug, title, tagline, status)
values ('00000000-0000-4000-a000-000000000001', 'planificador-secreto', 'Planificador secreto', 'Borrador', 'draft');

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select pg_temp.check((select count(*) from public.search_artifacts()) = 20, 'sin filtros devuelve los 20 aprobados');
select pg_temp.check((select max(total_count) from public.search_artifacts(page_size => 5)) = 20, 'total_count cuenta todo aunque se pagine');
select pg_temp.check((select count(*) from public.search_artifacts(page_size => 5)) = 5, 'respeta el tamaño de página');
select pg_temp.check((select count(*) from public.search_artifacts(page_size => 1000)) = 20, 'limita el tamaño de página a 48');

-- Búsqueda por prefijo, sin acentos y sin mayúsculas.
select pg_temp.check((select slug from public.search_artifacts(q => 'PLANI') limit 1) = 'planificador-semanal', 'busca por prefijo');
select pg_temp.check((select count(*) from public.search_artifacts(q => 'gráfi')) >= 1, 'busca sin acentos por etiqueta');
select pg_temp.check((select count(*) from public.search_artifacts(q => 'planificador secreto')) = 0, 'no muestra borradores');
select pg_temp.check((select count(*) from public.search_artifacts(q => '!!! ???')) = 20, 'una búsqueda sin palabras no filtra');
select pg_temp.check((select count(*) from public.search_artifacts(q => 'zzzzinexistente')) = 0, 'sin coincidencias devuelve vacío');

-- Filtros.
select pg_temp.check((select bool_and(price_cents = 0) from public.search_artifacts(price => 'free')), 'filtro gratis');
select pg_temp.check((select bool_and(price_cents > 0) from public.search_artifacts(price => 'paid')), 'filtro de pago');
select pg_temp.check((select count(*) from public.search_artifacts(category => 'utilidades')) = 4, 'filtro por categoría');
select pg_temp.check((select bool_and(license_type = 'commercial') from public.search_artifacts(license => 'commercial')), 'filtro por licencia');
select pg_temp.check((select count(*) from public.search_artifacts(featured_only => true)) = 6, 'solo destacados');
select pg_temp.check((select bool_and(creator_username = 'marco_demo') from public.search_artifacts(creator => 'marco_demo')), 'filtro por creador');

-- Orden.
select pg_temp.check((select slug from public.search_artifacts(sort => 'popular') limit 1) = 'planificador-semanal', 'populares primero');
select pg_temp.check((select price_cents from public.search_artifacts(sort => 'price_desc') limit 1) = 1900, 'precio de mayor a menor');
select pg_temp.check((select price_cents from public.search_artifacts(sort => 'price_asc') limit 1) = 0, 'precio de menor a mayor');

do $$ begin
  perform public.search_artifacts(sort => 'drop table');
  raise exception 'FALLO: un orden desconocido debe rechazarse';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.search_artifacts(price => 'gratis');
  raise exception 'FALLO: un filtro de precio desconocido debe rechazarse';
exception when invalid_parameter_value then null; end $$;

-- El cliente no puede marcar destacados.
reset role;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-a000-000000000001', 'role', 'authenticated')::text, true);
set local role authenticated;
do $$ begin
  update public.artifacts set featured = true where slug = 'planificador-semanal';
  raise exception 'FALLO: un creador no puede destacarse a sí mismo';
exception when insufficient_privilege then null; end $$;
reset role;

-- Creadores destacados.
set local role anon;
select pg_temp.check((select count(*) from public.featured_creators()) = 3, 'tres creadores con catálogo');
select pg_temp.check((select sum(artifact_count) from public.featured_creators()) = 20, 'cuenta sus artefactos aprobados');
reset role;

rollback;
