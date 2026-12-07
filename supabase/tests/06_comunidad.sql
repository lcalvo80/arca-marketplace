-- Fase 7: valoraciones, respuesta del creador, favoritos y avisos de versión.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('d0000000-0000-4000-a000-000000000001', 'crea@example.com', '{}'),
  ('d0000000-0000-4000-a000-000000000002', 'tiene@example.com', '{}'),
  ('d0000000-0000-4000-a000-000000000003', 'mira@example.com', '{}');
update public.profiles set role = 'creator' where id = 'd0000000-0000-4000-a000-000000000001';
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('e0000000-0000-4000-a000-000000000001', 'd0000000-0000-4000-a000-000000000001', 'valorable', 'Valorable', 0, 'approved', now()),
  ('e0000000-0000-4000-a000-000000000002', 'd0000000-0000-4000-a000-000000000001', 'borrador-c', 'Borrador', 0, 'draft', null);
insert into public.entitlements (buyer_id, artifact_id) values
  ('d0000000-0000-4000-a000-000000000002', 'e0000000-0000-4000-a000-000000000001'),
  ('d0000000-0000-4000-a000-000000000001', 'e0000000-0000-4000-a000-000000000001');

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;

-- ---------- Valorar ----------
select pg_temp.as_user('d0000000-0000-4000-a000-000000000003');
do $$ begin
  insert into public.reviews (artifact_id, buyer_id, rating) values ('e0000000-0000-4000-a000-000000000001', auth.uid(), 5);
  raise exception 'FALLO: sin tenerlo no se valora';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('d0000000-0000-4000-a000-000000000001');
do $$ begin
  insert into public.reviews (artifact_id, buyer_id, rating) values ('e0000000-0000-4000-a000-000000000001', auth.uid(), 5);
  raise exception 'FALLO: el creador no se valora a sí mismo';
exception when insufficient_privilege then null; end $$;
reset role;
select pg_temp.as_user('d0000000-0000-4000-a000-000000000002');
insert into public.reviews (artifact_id, buyer_id, rating, body)
values ('e0000000-0000-4000-a000-000000000001', auth.uid(), 4, 'Muy útil');
reset role;
update public.reviews set id = 'f0000000-0000-4000-a000-000000000001' where artifact_id = 'e0000000-0000-4000-a000-000000000001';
select pg_temp.as_user('d0000000-0000-4000-a000-000000000002');
do $$ begin
  insert into public.reviews (artifact_id, buyer_id, rating) values ('e0000000-0000-4000-a000-000000000001', auth.uid(), 3);
  raise exception 'FALLO: una valoración por persona';
exception when unique_violation then null; end $$;
do $$ begin
  update public.reviews set creator_reply = 'Me respondo' where id = 'f0000000-0000-4000-a000-000000000001';
  raise exception 'FALLO: el comprador no escribe la respuesta del creador';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.reply_to_review('f0000000-0000-4000-a000-000000000001', 'Hola');
  raise exception 'FALLO: solo responde el creador';
exception when insufficient_privilege then null; end $$;
update public.reviews set rating = 5 where id = 'f0000000-0000-4000-a000-000000000001';
reset role;
select pg_temp.check((select rating_avg = 5 and rating_count = 1 from public.artifacts where id = 'e0000000-0000-4000-a000-000000000001'),
  'la media se actualiza');
select pg_temp.check((select updated_at is not null from public.reviews where id = 'f0000000-0000-4000-a000-000000000001'),
  'se anota la edición');

-- ---------- Responder ----------
select pg_temp.as_user('d0000000-0000-4000-a000-000000000001');
select public.reply_to_review('f0000000-0000-4000-a000-000000000001', '  ¡Gracias!  ');
select pg_temp.check((select creator_reply = '¡Gracias!' and creator_reply_at is not null from public.reviews
                       where id = 'f0000000-0000-4000-a000-000000000001'), 'el creador responde');
select public.reply_to_review('f0000000-0000-4000-a000-000000000001', '');
select pg_temp.check((select creator_reply is null and creator_reply_at is null from public.reviews
                       where id = 'f0000000-0000-4000-a000-000000000001'), 'y puede quitar su respuesta');
reset role;
select pg_temp.as_user('d0000000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) = 1 from public.reviews where artifact_id = 'e0000000-0000-4000-a000-000000000001'),
  'las valoraciones son públicas');
reset role;

-- ---------- Favoritos y avisos ----------
select pg_temp.as_user('d0000000-0000-4000-a000-000000000003');
insert into public.favorites (user_id, artifact_id) values (auth.uid(), 'e0000000-0000-4000-a000-000000000001');
insert into public.version_alerts (user_id, artifact_id) values (auth.uid(), 'e0000000-0000-4000-a000-000000000001');
do $$ begin
  insert into public.version_alerts (user_id, artifact_id) values (auth.uid(), 'e0000000-0000-4000-a000-000000000002');
  raise exception 'FALLO: no se pide aviso de un borrador ajeno';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.version_alerts (user_id, artifact_id) values ('d0000000-0000-4000-a000-000000000002', 'e0000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: no se pide aviso en nombre de otro';
exception when insufficient_privilege then null; end $$;
select pg_temp.check((select count(*) = 1 from public.version_alerts), 've su aviso');
reset role;
select pg_temp.as_user('d0000000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) = 0 from public.version_alerts) and (select count(*) = 0 from public.favorites),
  'los avisos y favoritos ajenos son privados');
reset role;
select pg_temp.as_user('d0000000-0000-4000-a000-000000000003');
delete from public.version_alerts where artifact_id = 'e0000000-0000-4000-a000-000000000001';
select pg_temp.check((select count(*) = 0 from public.version_alerts), 'quita su aviso');
reset role;

rollback;
