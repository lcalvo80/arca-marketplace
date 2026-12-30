-- Pruebas de reglas de acceso (RLS). Cada bloque falla con un error si algo no se cumple.
-- Se ejecuta dentro de una transacción que se deshace al final.
begin;

-- Usuarios de prueba: un comprador, una creadora (lucia_demo del seed) y un admin.
insert into auth.users (id, email, raw_user_meta_data) values
  ('10000000-0000-4000-a000-000000000001', 'comprador@example.com', '{}'),
  ('10000000-0000-4000-a000-000000000002', 'admin@example.com', '{"full_name": "Admin"}'),
  ('10000000-0000-4000-a000-000000000003', 'otro.comprador@example.com', '{}');
update public.profiles set role = 'admin' where id = '10000000-0000-4000-a000-000000000002';

-- Un artefacto en borrador de la creadora.
insert into public.artifacts (id, creator_id, slug, title, status)
values ('20000000-0000-4000-a000-000000000001', '00000000-0000-4000-a000-000000000001', 'borrador-privado', 'Borrador privado', 'draft');

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;

create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  execute 'set local role anon';
end;
$$;

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then
    raise exception 'FALLO: %', msg;
  end if;
end;
$$;

-- El trigger de alta crea el perfil como buyer con un username válido.
select pg_temp.check(
  (select role = 'buyer' and username = 'comprador' from public.profiles where id = '10000000-0000-4000-a000-000000000001'),
  'el alta crea el perfil buyer con username derivado del email');

-- ---------- Visitante anónimo ----------
select pg_temp.as_anon();
select pg_temp.check((select count(*) from public.artifacts) = 20, 'anon ve solo los 20 artefactos aprobados');
select pg_temp.check((select count(*) from public.categories) = 7, 'anon ve las 7 categorías (V2.0, PRO-04)');
do $$ begin
  perform stripe_account_id from public.profiles limit 1;
  raise exception 'FALLO: anon no debe leer stripe_account_id';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform 1 from public.waitlist;
  raise exception 'FALLO: anon no debe leer la lista de espera';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.waitlist (email, role_interest, source) values ('interesado@example.com', 'creator', 'test');
  raise exception 'FALLO: la lista de espera solo se rellena desde el servidor (B-09)';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.artifacts (creator_id, slug, title) values ('00000000-0000-4000-a000-000000000001', 'x-anon', 'Anon');
  raise exception 'FALLO: anon no debe crear artefactos';
exception when insufficient_privilege then null; end $$;
reset role;

-- ---------- Comprador ----------
select pg_temp.as_user('10000000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.artifacts where slug = 'borrador-privado') = 0,
  'un comprador no ve borradores ajenos');
do $$ begin
  update public.profiles set role = 'admin' where id = auth.uid();
  raise exception 'FALLO: nadie puede cambiarse el rol';
exception when insufficient_privilege then null; end $$;
update public.profiles set bio = 'Hola' where id = '00000000-0000-4000-a000-000000000001';
reset role;
select pg_temp.check((select bio is distinct from 'Hola' from public.profiles where id = '00000000-0000-4000-a000-000000000001'),
  'un usuario no edita perfiles ajenos');

select pg_temp.as_user('10000000-0000-4000-a000-000000000001');
do $$ begin
  insert into public.artifacts (creator_id, slug, title) values (auth.uid(), 'de-comprador', 'De comprador');
  raise exception 'FALLO: un buyer no puede crear artefactos';
exception when insufficient_privilege then null; end $$;

-- Valorar sin haberlo conseguido: prohibido.
do $$ begin
  insert into public.reviews (artifact_id, buyer_id, rating)
  select id, auth.uid(), 5 from public.artifacts where slug = 'planificador-semanal';
  raise exception 'FALLO: no se puede valorar sin acceso';
exception when insufficient_privilege then null; end $$;

-- Conseguir gratis y luego valorar: permitido; la media se actualiza.
select public.claim_free_artifact((select id from public.artifacts where slug = 'planificador-semanal'));
select pg_temp.check((select count(*) from public.entitlements) = 1, 'el comprador ve su acceso');
insert into public.reviews (artifact_id, buyer_id, rating)
select id, auth.uid(), 4 from public.artifacts where slug = 'planificador-semanal';
select pg_temp.check((select rating_avg = 4 and rating_count = 1 from public.artifacts where slug = 'planificador-semanal'),
  'la valoración actualiza la media');

-- No se puede conseguir gratis algo de pago.
do $$ begin
  perform public.claim_free_artifact((select id from public.artifacts where slug = 'panel-de-ventas'));
  raise exception 'FALLO: claim_free_artifact no debe aceptar artefactos de pago';
exception when invalid_parameter_value then null; end $$;

-- Favoritos y reportes.
insert into public.favorites (user_id, artifact_id) select auth.uid(), id from public.artifacts where slug = 'panel-de-ventas';
select public.submit_report((select id from public.artifacts where slug = 'panel-de-ventas' limit 1), 'broken',
  'La descarga se corta a la mitad y el ZIP no abre.');
select pg_temp.check((select count(*) from public.orders) = 0, 'el comprador no ve pedidos ajenos');
do $$ begin
  perform 1 from public.audit_log;
  if found then raise exception 'FALLO: un comprador no debe ver la auditoría'; end if;
end $$;

-- Hazte creador: pasa a creator y entra como fundador (quedan plazas).
select pg_temp.check((select role = 'creator' and is_founding_creator from public.become_creator()),
  'become_creator convierte en creador fundador');
reset role;

-- El otro comprador no ve los favoritos ni el acceso del primero.
select pg_temp.as_user('10000000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) from public.favorites) = 0, 'los favoritos son privados');
select pg_temp.check((select count(*) from public.entitlements) = 0, 'los accesos son privados');
reset role;

-- ---------- Creadora ----------
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.artifacts where slug = 'borrador-privado') = 1,
  'la creadora ve su borrador');
do $$ begin
  update public.artifacts set status = 'approved' where slug = 'borrador-privado';
  raise exception 'FALLO: la creadora no puede aprobarse a sí misma';
exception when insufficient_privilege then null; end $$;
do $$ begin
  update public.artifacts set status = 'pending_review' where slug = 'borrador-privado';
  raise exception 'FALLO: no se envía a revisión sin paquete';
exception when check_violation then null; end $$;
do $$ begin
  insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256)
  values ('20000000-0000-4000-a000-000000000001', '1.0.0', '00000000-0000-4000-a000-000000000001/x/a.html', 10, repeat('a', 64));
  raise exception 'FALLO: la creadora no crea versiones saltándose el análisis';
exception when insufficient_privilege then null; end $$;
-- Las versiones las crea el servidor tras el análisis (MOD-01).
reset role;
insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256)
values ('20000000-0000-4000-a000-000000000001', '1.0.0', '00000000-0000-4000-a000-000000000001/x/a.html', 10, repeat('a', 64));
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');
update public.artifacts set status = 'pending_review' where slug = 'borrador-privado';
do $$ begin
  update public.artifacts set sales_count = 999 where slug = 'borrador-privado';
  raise exception 'FALLO: los contadores no se editan desde el cliente';
exception when insufficient_privilege then null; end $$;
insert into public.artifacts (creator_id, slug, title) values (auth.uid(), 'nuevo-de-lucia', 'Nuevo de Lucía');
do $$ begin
  insert into public.artifacts (creator_id, slug, title) values ('00000000-0000-4000-a000-000000000002', 'suplantacion', 'Suplantación');
  raise exception 'FALLO: no se crean artefactos a nombre de otro';
exception when insufficient_privilege then null; end $$;
-- Ve el pedido de su artefacto, pero no puede crearlos.
do $$ begin
  insert into public.orders (buyer_id, artifact_id, amount_cents) values (auth.uid(), '20000000-0000-4000-a000-000000000001', 0);
  raise exception 'FALLO: los pedidos no se crean desde el cliente';
exception when insufficient_privilege then null; end $$;
reset role;

-- Otro creador no ve el artefacto pendiente de Lucía.
select pg_temp.as_user('00000000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) from public.artifacts where slug = 'borrador-privado') = 0,
  'otro creador no ve artefactos pendientes ajenos');
reset role;

-- ---------- Admin ----------
select pg_temp.as_user('10000000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) from public.artifacts) = 22, 'el admin ve todos los artefactos');
update public.artifacts set status = 'approved' where slug = 'borrador-privado';
select pg_temp.check((select published_at is not null from public.artifacts where slug = 'borrador-privado'),
  'aprobar fija published_at');
update public.platform_settings set default_fee_bps = 1200;
select pg_temp.check((select count(*) from public.reports) = 1, 'el admin ve los reportes');
reset role;

-- ---------- Storage ----------
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');
insert into storage.objects (bucket_id, name) values ('artifact-media', '00000000-0000-4000-a000-000000000001/a1/foto.png');
do $$ begin
  insert into storage.objects (bucket_id, name) values ('artifact-media', '00000000-0000-4000-a000-000000000002/a1/foto.png');
  raise exception 'FALLO: no se sube a la carpeta de otro usuario';
exception when insufficient_privilege then null; end $$;
reset role;

select pg_temp.as_user('10000000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'artifact-files') = 0,
  'los paquetes privados no se listan desde el cliente');
do $$ begin
  insert into storage.objects (bucket_id, name) values ('artifact-media', '10000000-0000-4000-a000-000000000003/x/portada.png');
  raise exception 'FALLO: un buyer no sube medios de artefactos';
exception when insufficient_privilege then null; end $$;
insert into storage.objects (bucket_id, name) values ('avatars', '10000000-0000-4000-a000-000000000003/avatar.png');
-- Ver los propios archivos públicos es lo que permite borrarlos o sustituirlos.
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'avatars') = 1,
  'cada usuario ve su avatar');
delete from storage.objects where bucket_id = 'avatars';
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'avatars') = 0,
  'cada usuario borra su avatar');
insert into storage.objects (bucket_id, name) values ('avatars', '10000000-0000-4000-a000-000000000003/avatar.png');
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from storage.objects where bucket_id = 'avatars') = 0,
  'nadie ve los archivos de otro usuario');
reset role;

-- ---------- Búsqueda ----------
select pg_temp.check(
  (select count(*) from public.artifacts
    where search_vector @@ websearch_to_tsquery('simple', extensions.unaccent('extensions.unaccent'::regdictionary, 'gráficos'))) >= 1,
  'la búsqueda encuentra por etiqueta sin acentos');

rollback;
