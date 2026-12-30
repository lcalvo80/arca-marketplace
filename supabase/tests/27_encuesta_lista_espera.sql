-- C27 · T28: la encuesta de la lista de espera es anónima, cualquiera responde
-- y solo el admin ve el resumen. Se deshace al final.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('27a00000-0000-4000-a000-000000000001', 'encuesta.admin@example.com', '{}'),
  ('27a00000-0000-4000-a000-000000000002', 'encuesta.curiosa@example.com', '{}');
update public.profiles set role = 'admin' where id = '27a00000-0000-4000-a000-000000000001';

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;

create function pg_temp.fails(stmt text, msg text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    return;
  end;
  raise exception 'FALLO: %', msg;
end;
$$;

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
end;
$$;

create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  execute 'set local role anon';
end;
$$;

-- B-09: con la clave pública nadie responde ni lee; solo el servidor.
select pg_temp.as_anon();
select pg_temp.fails($$insert into public.waitlist_survey (role_interest, categories, price_band)
                       values ('buyer', '{}', 'gratis')$$, 'un visitante no escribe sin pasar por el servidor');
select pg_temp.fails($$select * from public.waitlist_survey$$, 'un visitante no lee las respuestas');
select pg_temp.fails($$select public.waitlist_survey_summary()$$, 'un visitante no ve el resumen');
reset role;

select pg_temp.as_user('27a00000-0000-4000-a000-000000000002');
select pg_temp.fails($$insert into public.waitlist_survey (role_interest, categories, price_band)
                       values ('buyer', '{}', 'gratis')$$, 'un usuario no escribe sin pasar por el servidor');
select pg_temp.fails($$select * from public.waitlist_survey$$, 'un usuario no lee las respuestas');
select pg_temp.fails($$select public.waitlist_survey_summary()$$, 'un usuario no ve el resumen');
reset role;

-- El servidor guarda las respuestas; la tabla solo admite lo previsto.
set local role service_role;
insert into public.waitlist_survey (role_interest, categories, price_band, comment, source)
values ('buyer', array['productividad', 'negocios'], '5_15', 'Plantillas para facturas', 'home');
insert into public.waitlist_survey (role_interest, categories, price_band)
values ('creator', array['productividad'], 'gratis'),
       ('both', array['negocios', 'utilidades'], 'hasta_5');
select pg_temp.fails($$insert into public.waitlist_survey (role_interest, categories, price_band)
                       values ('buyer', array['casinos'], 'gratis')$$, 'solo categorías del catálogo inicial');
select pg_temp.fails($$insert into public.waitlist_survey (role_interest, categories, price_band)
                       values ('buyer', '{}', 'un_millon')$$, 'solo los tramos de precio previstos');
select pg_temp.fails($$insert into public.waitlist_survey (role_interest, categories, price_band, comment)
                       values ('buyer', '{}', 'gratis', repeat('x', 501))$$, 'el comentario tiene un máximo de 500 caracteres');
reset role;

-- La tabla no guarda nada que identifique a quien responde.
select pg_temp.check(not exists (
  select 1 from information_schema.columns
   where table_schema = 'public' and table_name = 'waitlist_survey'
     and column_name in ('email', 'user_id', 'ip')),
  'la encuesta no guarda correo, usuario ni IP');

-- El admin ve el resumen agregado.
select pg_temp.as_user('27a00000-0000-4000-a000-000000000001');
select pg_temp.check((select (public.waitlist_survey_summary() ->> 'total')::int = 3), 'el admin ve el resumen');
reset role; -- sigue con la sesión del admin, para guardar el resultado en una tabla temporal
create temp table t_res on commit drop as select public.waitlist_survey_summary() as r;
select pg_temp.check((select (r ->> 'total')::int = 3 from t_res), 'el resumen cuenta las tres respuestas');
select pg_temp.check((select (r -> 'categories' ->> 'productividad')::int = 2 from t_res), 'recuento por categoría');
select pg_temp.check((select (r -> 'categories' ->> 'negocios')::int = 2 from t_res), 'una respuesta puede marcar varias categorías');
select pg_temp.check((select (r -> 'prices' ->> 'gratis')::int = 1 from t_res), 'recuento por tramo de precio');
select pg_temp.check((select (r -> 'roles' ->> 'both')::int = 1 from t_res), 'recuento por interés');
select pg_temp.check((select jsonb_array_length(r -> 'comments') = 1 from t_res), 'solo los comentarios escritos');
select pg_temp.check((select r -> 'comments' -> 0 ->> 'comment' = 'Plantillas para facturas' from t_res),
  'el comentario aparece tal cual');

rollback;
