-- MOD-01: los paquetes pasan por cuarentena y solo el servidor crea versiones.
-- Se deshace al final.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('34a00000-0000-4000-a000-000000000001', 'cuarentena.creadora@example.com', '{}'),
  ('34a00000-0000-4000-a000-000000000002', 'cuarentena.otra@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now()
 where id in ('34a00000-0000-4000-a000-000000000001', '34a00000-0000-4000-a000-000000000002');
insert into public.artifacts (id, creator_id, slug, title) values
  ('34b00000-0000-4000-a000-000000000001', '34a00000-0000-4000-a000-000000000001', 'cuarentena-uno', 'Uno'),
  ('34b00000-0000-4000-a000-000000000002', '34a00000-0000-4000-a000-000000000001', 'cuarentena-dos', 'Dos');

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;
create function pg_temp.fails(stmt text, code text, msg text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if sqlstate <> code then raise exception 'FALLO: % (dio % %)', msg, sqlstate, sqlerrm; end if;
    return;
  end;
  raise exception 'FALLO: %', msg;
end;
$$;
create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
-- Reserva una subida como la creadora y deja su nombre a mano.
create temp table subida (nombre text primary key, id uuid, path text);
grant all on subida to authenticated, service_role;
create function pg_temp.reserva(nombre text, target uuid, new_version text default null) returns void
language plpgsql as $$
begin
  perform pg_temp.as_user('34a00000-0000-4000-a000-000000000001');
  insert into subida select reserva.nombre, r.upload_id, r.upload_path
    from public.create_package_upload(target, 'paquete.zip', 100, repeat('AB', 32), new_version) r;
  execute 'reset role';
end;
$$;
-- El navegador sube el archivo con la URL firmada.
create function pg_temp.sube(n text, bytes int) returns void language sql as $$
  insert into storage.objects (bucket_id, name, metadata)
  select 'package-quarantine', path, jsonb_build_object('size', bytes) from subida where nombre = n
$$;
create function pg_temp.termina(n text) returns text language plpgsql as $$
declare r text;
begin
  perform pg_temp.as_user('34a00000-0000-4000-a000-000000000001');
  r := public.finalize_package_upload((select id from subida where nombre = n));
  execute 'reset role';
  return r;
end;
$$;
create function pg_temp.estado(n text) returns text language sql as $$
  select u.status from public.package_uploads u join subida s using (id) where s.nombre = n
$$;
create function pg_temp.completa(n text, intento int, ver text, ruta text) returns text[] language sql as $$
  select public.complete_package_upload((select id from subida where nombre = n), intento, ver, ruta, 120,
    repeat('f', 64), '{"schemaVersion": 1}', 'Instala', 'Prueba', '[]')
$$;

-- ---------- Reservar ----------
select pg_temp.as_user('34a00000-0000-4000-a000-000000000002');
select pg_temp.fails($$select * from public.create_package_upload('34b00000-0000-4000-a000-000000000001',
  'x.zip', 1, repeat('a', 64))$$, '42501', 'no se sube al producto de otra persona');
reset role;
select pg_temp.as_user('34a00000-0000-4000-a000-000000000001');
select pg_temp.fails($$select * from public.create_package_upload('34b00000-0000-4000-a000-000000000001',
  'x.zip', 26214401, repeat('a', 64))$$, '23514', 'no más de 25 MB');
select pg_temp.fails($$select * from public.create_package_upload('34b00000-0000-4000-a000-000000000001',
  'x.zip', 1, 'no-es-huella')$$, '23514', 'la huella tiene que ser SHA-256');
reset role;

-- ---------- Terminar la subida: el archivo tiene que estar y medir lo dicho ----------
select pg_temp.reserva('a', '34b00000-0000-4000-a000-000000000001');
select pg_temp.fails($$select pg_temp.termina('a')$$, 'P0002', 'sin archivo no se analiza nada');
reset role;
select pg_temp.check(pg_temp.estado('a') = 'awaiting', 'puede volver a intentarlo');
select pg_temp.check(public.claim_package_upload((select id from subida where nombre = 'a')) is null,
  'lo que no ha llegado no se analiza');
select pg_temp.sube('a', 100);
select pg_temp.as_user('34a00000-0000-4000-a000-000000000002');
select pg_temp.fails($$select public.finalize_package_upload((select id from subida where nombre = 'a'))$$,
  '42501', 'nadie termina la subida de otra persona');
select pg_temp.check((select count(*) = 0 from (select id from public.package_uploads) x), 'nadie ve subidas ajenas');
reset role;
select pg_temp.check(pg_temp.termina('a') = 'queued', 'entra en la cola');
select pg_temp.check(pg_temp.termina('a') = 'queued', 'repetir el aviso no crea otro trabajo');

select pg_temp.reserva('corto', '34b00000-0000-4000-a000-000000000002');
select pg_temp.sube('corto', 99);
select pg_temp.check(pg_temp.termina('corto') = 'rejected', 'un archivo de otro tamaño se rechaza');

-- Solo un análisis a la vez por producto.
select pg_temp.reserva('b', '34b00000-0000-4000-a000-000000000001');
select pg_temp.sube('b', 100);
select pg_temp.fails($$select pg_temp.termina('b')$$, '55006', 'no dos análisis a la vez del mismo producto');
reset role;

-- ---------- Permisos ----------
select pg_temp.as_user('34a00000-0000-4000-a000-000000000001');
select pg_temp.fails($$select path from public.package_uploads$$, '42501', 'la ruta en cuarentena no se ve');
select pg_temp.fails($$update public.package_uploads set status = 'scanned'$$, '42501', 'el estado no se cambia');
select pg_temp.fails($$select public.claim_package_upload()$$, '42501', 'la creadora no toma trabajos');
select pg_temp.fails($$select public.package_upload_attempt(gen_random_uuid(), 1)$$, '42501', 'función interna');
select pg_temp.fails($$select public.complete_package_upload(gen_random_uuid(), 1, '1.0.0', 'x', 1, repeat('a', 64),
  '{}', '', '', '[]')$$, '42501', 'la creadora no da por bueno un paquete');
select pg_temp.fails($$insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256)
  values ('34b00000-0000-4000-a000-000000000001', '1.0.0', 'x.zip', 1, repeat('a', 64))$$, '42501',
  'la creadora no crea versiones sin análisis');
select pg_temp.fails($$insert into storage.objects (bucket_id, name) values
  ('artifact-files', '34a00000-0000-4000-a000-000000000001/34b00000-0000-4000-a000-000000000001/package/x.zip')$$,
  '42501', 'la creadora no escribe paquetes finales');
select pg_temp.fails($$insert into storage.objects (bucket_id, name) values
  ('package-quarantine', '34a00000-0000-4000-a000-000000000001/x.zip')$$, '42501', 'ni en cuarentena sin URL firmada');
select pg_temp.check((select count(*) = 0 from storage.objects where bucket_id = 'package-quarantine'),
  'la cuarentena no se lee desde la web');
insert into storage.objects (bucket_id, name) values
  ('artifact-media', '34a00000-0000-4000-a000-000000000001/34b00000-0000-4000-a000-000000000001/cover/x.png');
reset role;
set local role anon;
select pg_temp.fails($$select id from public.package_uploads$$, '42501', 'un visitante no ve subidas');
reset role;

-- ---------- Análisis: intentos, relevo y resultado ----------
create temp table tomado as select public.claim_package_upload((select id from subida where nombre = 'a')) j;
select pg_temp.check((select j ->> 'attempt' = '1' and j ->> 'license' is not null
                        and j ->> 'sha256' = repeat('ab', 32) from tomado), 'el servidor toma el trabajo');
select pg_temp.check(public.claim_package_upload((select id from subida where nombre = 'a')) is null,
  'otro proceso no toma un trabajo en marcha');
-- El proceso murió: pasado el bloqueo lo toma otro, y el primero ya no puede escribir.
update public.package_uploads set locked_until = now() - interval '1 second' where status = 'scanning';
select pg_temp.check(public.claim_package_upload((select id from subida where nombre = 'a')) ->> 'attempt' = '2',
  'un análisis muerto se retoma');
select pg_temp.check(pg_temp.completa('a', 1, '1.0.0', 'viejo.zip') is null, 'el intento relevado no crea la versión');
select pg_temp.check(public.retry_package_upload((select id from subida where nombre = 'a'), 1, 'x') is null,
  'ni devuelve el trabajo a la cola');
select pg_temp.check(not public.reject_package_upload((select id from subida where nombre = 'a'), 1, 'formato', '[]',
  repeat('a', 64), 1), 'ni lo rechaza');
select pg_temp.check((select count(*) = 0 from public.artifact_versions
  where artifact_id = '34b00000-0000-4000-a000-000000000001'), 'sigue sin haber versión');
select pg_temp.check(pg_temp.completa('a', 2, '1.0.0', 'uno.zip') = '{}', 'el intento bueno crea la versión');
select pg_temp.check((select review_status = 'pending' and not is_current and prompt_md = 'Instala'
                        and sha256 = repeat('f', 64)
                        from public.artifact_versions where artifact_id = '34b00000-0000-4000-a000-000000000001'),
  'queda en revisión, sin publicar');
select pg_temp.check((select e.actor_id = '34a00000-0000-4000-a000-000000000001'
                        from public.artifact_version_events e join public.artifact_versions v on v.id = e.version_id
                       where v.artifact_id = '34b00000-0000-4000-a000-000000000001'), 'el historial dice quién la subió');
select pg_temp.check((select u.status = 'scanned' and u.sha256 = repeat('ab', 32) and u.package_sha256 = repeat('f', 64)
                        and u.version_id is not null from public.package_uploads u join subida s using (id)
                       where s.nombre = 'a'), 'quedan las dos huellas y la versión');
select pg_temp.check(pg_temp.completa('a', 2, '1.0.0', 'uno.zip') is null, 'completar dos veces no crea otra');

-- Otro paquete del borrador sustituye al pendiente y dice cuál borrar.
select pg_temp.check(pg_temp.termina('b') = 'queued', 'ahora sí entra el segundo paquete');
select public.claim_package_upload((select id from subida where nombre = 'b'));
select pg_temp.check(pg_temp.completa('b', 1, '1.0.0', 'dos.zip') = array['uno.zip'], 'sustituye al anterior');
select pg_temp.check((select count(*) = 1 and max(file_path) = 'dos.zip' from public.artifact_versions
  where artifact_id = '34b00000-0000-4000-a000-000000000001'), 'solo queda el nuevo');

-- Rechazo: motivo para la creadora y registro para moderación, con límite de avisos.
select pg_temp.reserva('malo', '34b00000-0000-4000-a000-000000000002');
select pg_temp.sube('malo', 100);
select pg_temp.termina('malo');
select public.claim_package_upload((select id from subida where nombre = 'malo'));
select pg_temp.check(public.reject_package_upload((select id from subida where nombre = 'malo'), 1, 'validacion',
  (select jsonb_agg(jsonb_build_object('code', 'zip-slip', 'severity', 'block', 'message', 'x')) from generate_series(1, 80)),
  repeat('CD', 32), 100), 'se rechaza');
select pg_temp.check((select r.sha256 = repeat('cd', 32) and jsonb_array_length(r.findings) = 50 and r.stage = 'validacion'
                        from public.package_rejections r where r.artifact_id = '34b00000-0000-4000-a000-000000000002'),
  'queda en el registro de rechazos, con 50 avisos como mucho');

-- El entorno aislado no responde: cinco intentos y falla. Nunca aparece una versión.
select pg_temp.reserva('caido', '34b00000-0000-4000-a000-000000000002');
select pg_temp.sube('caido', 100);
select pg_temp.termina('caido');
do $$
declare
  caido uuid := (select id from subida where nombre = 'caido');
begin
  for i in 1..5 loop
    if (public.claim_package_upload(caido) ->> 'attempt')::int is distinct from i then
      raise exception 'FALLO: intento %', i;
    end if;
    if public.retry_package_upload(caido, i, 'sin entorno aislado')
       is distinct from (case when i = 5 then 'failed' else 'queued' end) then
      raise exception 'FALLO: estado tras el intento %', i;
    end if;
    if i = 1 and public.claim_package_upload(caido) is not null then
      raise exception 'FALLO: no espera antes de reintentar';
    end if;
    update public.package_uploads set next_attempt_at = now() where id = caido;
  end loop;
  if public.claim_package_upload(caido) is not null then raise exception 'FALLO: un análisis fallido no sigue'; end if;
end $$;
select pg_temp.check((select count(*) = 0 from public.artifact_versions
  where artifact_id = '34b00000-0000-4000-a000-000000000002'), 'un fallo nunca crea la versión');

-- Si el proceso muere en el último intento, también falla.
select pg_temp.reserva('muerto', '34b00000-0000-4000-a000-000000000002');
select pg_temp.sube('muerto', 100);
select pg_temp.termina('muerto');
update public.package_uploads set status = 'scanning', attempts = 5, locked_until = now() - interval '1 second'
 where id = (select id from subida where nombre = 'muerto');
select pg_temp.check(public.claim_package_upload() is null, 'no hay sexto intento');
select pg_temp.check(pg_temp.estado('muerto') = 'failed', 'queda como fallido');

-- ---------- Versión nueva de un producto publicado ----------
select set_config('request.jwt.claims', '{}', true);
update public.artifact_versions set review_status = 'approved', is_current = true
 where artifact_id = '34b00000-0000-4000-a000-000000000001';
select pg_temp.fails($$select pg_temp.reserva('mal', '34b00000-0000-4000-a000-000000000001')$$, '22023',
  'un producto publicado pide número de versión');
reset role;
select pg_temp.fails($$select pg_temp.reserva('mal', '34b00000-0000-4000-a000-000000000001', '1.0.0')$$, '23514',
  'el número tiene que ser mayor');
reset role;
select pg_temp.reserva('nueva', '34b00000-0000-4000-a000-000000000001', '1.10.0');
select pg_temp.sube('nueva', 100);
select pg_temp.termina('nueva');
select public.claim_package_upload((select id from subida where nombre = 'nueva'));
select pg_temp.fails($$select pg_temp.completa('nueva', 1, '9.9.9', 'x.zip')$$, '22023', 'solo la versión pedida');
select pg_temp.check(pg_temp.completa('nueva', 1, '1.10.0', 'tres.zip') = '{}', 'no sustituye a la publicada');
select pg_temp.check((select count(*) = 2 from public.artifact_versions
  where artifact_id = '34b00000-0000-4000-a000-000000000001'), 'conviven la publicada y la nueva');

-- El ZIP de una versión publicada no se borra; el de una en revisión, sí.
select pg_temp.as_user('34a00000-0000-4000-a000-000000000001');
select pg_temp.check(not public.storage_file_deletable('artifact-files', 'dos.zip'), 'el paquete publicado no se borra');
select pg_temp.check(public.storage_file_deletable('artifact-files', 'tres.zip'), 'el que está en revisión, sí');
reset role;

-- ---------- Limpieza ----------
select pg_temp.reserva('olvidada', '34b00000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) = 0 from public.package_uploads_to_purge() p join subida s using (id)),
  'lo reciente no se borra');
update public.package_uploads set created_at = now() - interval '4 hours' where id in (select id from subida);
select pg_temp.check((select count(*) = (select count(*) from subida) from public.package_uploads_to_purge() p join subida s using (id)),
  'a las 3 horas se borra lo terminado y lo que no se llegó a subir');
select pg_temp.check(pg_temp.estado('olvidada') = 'expired', 'la subida olvidada caduca');
select public.package_uploads_purged((select array_agg(id) from subida));
select pg_temp.check((select count(*) = 0 from public.package_uploads_to_purge() p join subida s using (id)),
  'no se borra dos veces');

-- Tope diario por creador.
insert into public.package_uploads (artifact_id, creator_id, file_name, file_size, sha256, path, status)
select '34b00000-0000-4000-a000-000000000002', '34a00000-0000-4000-a000-000000000001', 'x.zip', 1, repeat('a', 64),
       'tope/' || n, 'expired' from generate_series(1, 40) n;
select pg_temp.fails($$select pg_temp.reserva('tope', '34b00000-0000-4000-a000-000000000002')$$, '54000',
  'no más de 40 subidas al día');
reset role;

rollback;
