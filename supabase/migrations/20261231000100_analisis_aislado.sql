-- MOD-01 (especificación V2.0, ADR 0011): los paquetes entran por un almacén de
-- cuarentena y los analiza un entorno aislado.
--
-- Antes, el navegador subía el ZIP al almacén definitivo y la web lo analizaba
-- en el momento. Además, un creador podía saltarse el análisis llamando a la
-- API de Supabase: insertar una versión a mano o sustituir el ZIP de una versión
-- ya aprobada. Ahora solo el servidor escribe versiones y paquetes finales, y
-- solo después de un análisis correcto.
--
-- Recorrido: awaiting (URL emitida) → queued (archivo recibido) → scanning →
-- scanned (versión creada, en revisión) | rejected (no pasa el análisis) |
-- failed (el análisis no se pudo hacer tras 5 intentos). expired: no se llegó a
-- subir. Ningún estado publica nada: la revisión humana sigue igual (MOD-04).

-- ---------------------------------------------------------------------------
-- Almacén de cuarentena: privado y sin ninguna política. Solo se escribe con la
-- URL firmada que da el servidor, y solo el servidor lo lee.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('package-quarantine', 'package-quarantine', false, 26214400, array[
    'application/zip', 'application/x-zip-compressed', 'application/octet-stream'
  ])
on conflict (id) do nothing;

create table public.package_uploads (
  id uuid primary key default gen_random_uuid(),
  -- Si se borra el borrador, la fila queda para poder limpiar su archivo.
  artifact_id uuid references public.artifacts (id) on delete set null,
  creator_id uuid not null references public.profiles (id) on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 255),
  file_size bigint not null check (file_size > 0 and file_size <= 26214400),
  -- Huella que calcula el navegador: el análisis comprueba que llegó lo mismo.
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  path text not null unique,
  -- Versión nueva de un producto publicado. Nulo: paquete de un borrador.
  new_version text,
  changelog_md text,
  instructions_md text,
  status text not null default 'awaiting' check (status in
    ('awaiting', 'queued', 'scanning', 'scanned', 'rejected', 'failed', 'expired')),
  attempts int not null default 0,
  locked_until timestamptz,
  next_attempt_at timestamptz,
  last_error text,
  rejection_stage text,
  findings jsonb not null default '[]'::jsonb check (jsonb_typeof(findings) = 'array'),
  -- Resultado: versión creada y huella del ZIP final que recibirá el comprador.
  version_id uuid references public.artifact_versions (id) on delete set null,
  package_sha256 text,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  purged_at timestamptz
);
create index package_uploads_artifact_idx on public.package_uploads (artifact_id, created_at desc);
create index package_uploads_creator_idx on public.package_uploads (creator_id, created_at desc);
create index package_uploads_version_idx on public.package_uploads (version_id);
create index package_uploads_due_idx on public.package_uploads (created_at)
  where status in ('queued', 'scanning');
create index package_uploads_purge_idx on public.package_uploads (created_at) where purged_at is null;
-- Un solo análisis a la vez por producto.
create unique index package_uploads_one_active on public.package_uploads (artifact_id)
  where status in ('queued', 'scanning');

alter table public.package_uploads enable row level security;
revoke all on public.package_uploads from anon, authenticated;
-- El creador sigue el estado de sus subidas; nada más es visible desde la web.
grant select (id, artifact_id, creator_id, file_name, status, rejection_stage, findings,
              next_attempt_at, locked_until, created_at)
  on public.package_uploads to authenticated;
create policy "Cada creador ve sus subidas" on public.package_uploads
  for select to authenticated using (creator_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Funciones del creador (con su sesión)
-- ---------------------------------------------------------------------------

-- Reserva una subida: devuelve su identificador y la ruta en cuarentena.
create function public.create_package_upload(
  target uuid, file_name text, file_size bigint, sha256 text,
  new_version text default null, changelog_md text default null, instructions_md text default null
) returns table (upload_id uuid, upload_path text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare
  me uuid := (select auth.uid());
  new_id uuid := gen_random_uuid();
begin
  if me is null or not public.can_publish() or not exists (
    select 1 from public.artifacts a where a.id = target and a.creator_id = me
  ) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501';
  end if;
  if new_version is null and exists (
    select 1 from public.artifact_versions v
     where v.artifact_id = target and v.review_status in ('approved', 'superseded')
  ) then
    raise exception 'Este producto ya tiene versiones publicadas' using errcode = '22023';
  end if;
  if new_version is not null then
    if new_version !~ '^\d{1,4}\.\d{1,4}\.\d{1,4}$' then
      raise exception 'Versión no válida' using errcode = '22023';
    end if;
    if exists (
      select 1 from public.artifact_versions v
       where v.artifact_id = target
         and string_to_array(v.version, '.')::int[] >= string_to_array(new_version, '.')::int[]
    ) then
      raise exception 'La versión % debe ser mayor que las anteriores', new_version using errcode = '23514';
    end if;
  end if;
  -- Límite de consumo (el entorno aislado tiene un cupo mensual).
  if (select count(*) from public.package_uploads u
       where u.creator_id = me and u.created_at > now() - interval '1 day') >= 40 then
    raise exception 'Demasiadas subidas en un día' using errcode = '54000';
  end if;
  -- Una subida anterior sin terminar deja de valer.
  update public.package_uploads u set status = 'expired', finished_at = now()
   where u.artifact_id = target and u.status = 'awaiting';

  insert into public.package_uploads (id, artifact_id, creator_id, file_name, file_size, sha256, path,
                                      new_version, changelog_md, instructions_md)
  values (new_id, target, me, left(file_name, 255), file_size, lower(sha256),
          me || '/' || new_id || '.zip', new_version, left(changelog_md, 20000), left(instructions_md, 20000));
  return query select new_id, me || '/' || new_id || '.zip';
end;
$$;

-- El navegador avisa de que terminó. Comprueba en el almacén que el archivo está
-- y mide lo declarado. Repetirla devuelve el mismo trabajo, sin crear otro.
create function public.finalize_package_upload(upload uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  u public.package_uploads;
  stored bigint;
begin
  select * into u from public.package_uploads p
   where p.id = upload and p.creator_id = (select auth.uid()) for update;
  if u.id is null or not public.can_publish() then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501';
  end if;
  if u.status <> 'awaiting' then return u.status; end if;
  if u.created_at < now() - interval '2 hours' then
    update public.package_uploads set status = 'expired', finished_at = now() where id = u.id;
    return 'expired';
  end if;
  select (o.metadata ->> 'size')::bigint into stored
    from storage.objects o where o.bucket_id = 'package-quarantine' and o.name = u.path;
  if stored is null then
    raise exception 'El archivo no ha llegado' using errcode = 'P0002';
  end if;
  if stored <> u.file_size then
    update public.package_uploads
       set status = 'rejected', rejection_stage = 'validacion', finished_at = now(),
           findings = '[{"code": "upload-mismatch", "severity": "block", "message": "El archivo recibido no es el que se eligió."}]'
     where id = u.id;
    return 'rejected';
  end if;
  begin
    update public.package_uploads set status = 'queued', next_attempt_at = now() where id = u.id;
  exception when unique_violation then
    raise exception 'Ya se está analizando otro paquete de este producto' using errcode = '55006';
  end;
  return 'queued';
end;
$$;

-- ---------------------------------------------------------------------------
-- Funciones del servidor (clave secreta)
-- ---------------------------------------------------------------------------

-- Toma un trabajo pendiente (el indicado o el más antiguo) y lo bloquea 4 minutos.
-- «attempts» identifica el intento: uno que llega tarde ya no puede escribir.
create function public.claim_package_upload(upload uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u public.package_uploads;
  license text;
begin
  -- De uno en uno, para que el tope de análisis a la vez sea exacto.
  perform pg_advisory_xact_lock(hashtext('claim_package_upload'));

  -- Agotados los intentos (también si el proceso murió): falla, nunca se aprueba.
  update public.package_uploads p
     set status = 'failed', finished_at = now(), locked_until = null
   where p.attempts >= 5 and p.status = 'scanning' and p.locked_until < now();

  if (select count(*) from public.package_uploads p
       where p.status = 'scanning' and p.locked_until >= now()) >= 4 then
    return null;
  end if;

  select * into u from public.package_uploads p
   where (upload is null or p.id = upload)
     and ((p.status = 'queued' and p.next_attempt_at <= now())
       or (p.status = 'scanning' and p.locked_until < now()))
   order by p.created_at limit 1 for update skip locked;
  if u.id is null then return null; end if;

  -- Producto borrado o cuenta bloqueada mientras esperaba.
  select a.license_type::text into license
    from public.artifacts a join public.profiles c on c.id = a.creator_id
   where a.id = u.artifact_id and a.creator_id = u.creator_id and c.blocked_at is null;
  if license is null then
    update public.package_uploads set status = 'failed', finished_at = now(), locked_until = null,
           last_error = 'producto o cuenta no disponibles' where id = u.id;
    return null;
  end if;

  update public.package_uploads
     set status = 'scanning', attempts = attempts + 1, locked_until = now() + interval '4 minutes'
   where id = u.id returning * into u;
  return jsonb_build_object(
    'id', u.id, 'attempt', u.attempts, 'artifact_id', u.artifact_id, 'creator_id', u.creator_id,
    'file_name', u.file_name, 'file_size', u.file_size, 'sha256', u.sha256, 'path', u.path,
    'new_version', u.new_version, 'license', license,
    -- Números ya usados: no se reutilizan (PKG-04).
    'used_versions', (select coalesce(jsonb_agg(v.version), '[]'::jsonb) from public.artifact_versions v
                       where v.artifact_id = u.artifact_id and v.review_status <> 'pending')
  );
end;
$$;

-- Fila del intento en curso, bloqueada; nula si otro intento lo relevó.
create function public.package_upload_attempt(upload uuid, attempt int) returns public.package_uploads
language sql security definer set search_path = '' as $$
  select * from public.package_uploads p
   where p.id = upload and p.attempts = attempt and p.status = 'scanning' for update
$$;

-- Análisis correcto: crea la versión (en revisión) y devuelve los paquetes que
-- sustituye, para borrarlos. Nulo si este intento ya no vale.
create function public.complete_package_upload(
  upload uuid, attempt int, version text, file_path text, file_size bigint, package_sha256 text,
  manifest jsonb, prompt_md text, tests_md text, findings jsonb
) returns text[]
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare
  u public.package_uploads;
  replaced text[] := '{}';
  kept_instructions text;
  created uuid;
begin
  u := public.package_upload_attempt(upload, attempt);
  if u.id is null or u.artifact_id is null then return null; end if;
  perform 1 from public.artifacts a where a.id = u.artifact_id for update;

  if u.new_version is null then
    -- En un borrador, subir otro paquete sustituye al pendiente.
    if exists (select 1 from public.artifact_versions v where v.artifact_id = u.artifact_id
                  and v.review_status in ('approved', 'superseded')) then
      raise exception 'Este producto ya tiene versiones publicadas' using errcode = '23514';
    end if;
    select coalesce(array_agg(v.file_path), '{}'), max(v.instructions_md)
      into replaced, kept_instructions
      from public.artifact_versions v where v.artifact_id = u.artifact_id and v.review_status = 'pending';
    delete from public.artifact_versions v where v.artifact_id = u.artifact_id and v.review_status = 'pending';
  elsif u.new_version <> version then
    raise exception 'La versión no es la pedida' using errcode = '22023';
  end if;

  insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256, manifest_json,
                                        prompt_md, tests_md, changelog_md, instructions_md)
  values (u.artifact_id, version, file_path, file_size, package_sha256, manifest, prompt_md, tests_md,
          u.changelog_md, coalesce(u.instructions_md, kept_instructions))
  returning id into created;
  -- La escribe el servidor, pero quien la subió fue el creador.
  update public.artifact_version_events e set actor_id = u.creator_id where e.version_id = created;

  update public.package_uploads p
     set status = 'scanned', findings = findings, version_id = created, package_sha256 = package_sha256,
         locked_until = null, finished_at = now()
   where p.id = u.id;
  return replaced;
end;
$$;

-- El paquete no pasa: queda el motivo y el registro de rechazos (C38).
create function public.reject_package_upload(
  upload uuid, attempt int, stage text, findings jsonb, actual_sha256 text, actual_size bigint
) returns boolean
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare
  u public.package_uploads;
  kept jsonb;
begin
  u := public.package_upload_attempt(upload, attempt);
  if u.id is null then return false; end if;
  select coalesce(jsonb_agg(f order by n), '[]'::jsonb) into kept
    from jsonb_array_elements(findings) with ordinality as e(f, n) where n <= 50;
  update public.package_uploads p
     set status = 'rejected', rejection_stage = stage, findings = kept, locked_until = null, finished_at = now()
   where p.id = u.id;
  insert into public.package_rejections (artifact_id, creator_id, file_name, file_size, sha256, stage, findings)
  values (u.artifact_id, u.creator_id, u.file_name, actual_size, lower(actual_sha256), stage, kept);
  return true;
end;
$$;

-- El análisis no se pudo hacer: se reintenta más tarde. Al quinto fallo, para.
create function public.retry_package_upload(upload uuid, attempt int, error text) returns text
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare
  u public.package_uploads;
  outcome text;
begin
  u := public.package_upload_attempt(upload, attempt);
  if u.id is null then return null; end if;
  outcome := case when u.attempts >= 5 then 'failed' else 'queued' end;
  update public.package_uploads p
     set status = outcome, last_error = left(error, 500), locked_until = null,
         next_attempt_at = now() + (array[interval '20 seconds', interval '2 minutes',
                                          interval '10 minutes', interval '1 hour'])[u.attempts],
         finished_at = case when outcome = 'failed' then now() end
   where p.id = u.id;
  return outcome;
end;
$$;

-- Limpieza: caduca lo que no se llegó a subir y devuelve los archivos que ya se
-- pueden borrar. Espera 3 horas porque la URL firmada vale 2.
create function public.package_uploads_to_purge() returns table (id uuid, path text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  update public.package_uploads set status = 'expired', finished_at = now()
   where status = 'awaiting' and created_at < now() - interval '2 hours';
  return query
    select u.id, u.path from public.package_uploads u
     where u.purged_at is null and u.status in ('scanned', 'rejected', 'failed', 'expired')
       and u.created_at < now() - interval '3 hours'
     order by u.created_at limit 100;
end;
$$;

create function public.package_uploads_purged(ids uuid[]) returns void
language sql security definer set search_path = '' as $$
  update public.package_uploads set purged_at = now() where id = any (ids)
$$;

-- El rechazo ya no lo registra la sesión del creador.
drop function public.record_package_rejection(uuid, text, bigint, text, text, jsonb);

do $$
declare
  f regprocedure;
begin
  foreach f in array array[
    'public.create_package_upload(uuid, text, bigint, text, text, text, text)',
    'public.finalize_package_upload(uuid)',
    'public.claim_package_upload(uuid)',
    'public.package_upload_attempt(uuid, int)',
    'public.complete_package_upload(uuid, int, text, text, bigint, text, jsonb, text, text, jsonb)',
    'public.reject_package_upload(uuid, int, text, jsonb, text, bigint)',
    'public.retry_package_upload(uuid, int, text)',
    'public.package_uploads_to_purge()',
    'public.package_uploads_purged(uuid[])'
  ]::regprocedure[] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to %I', f,
      case when f::text ~ 'create_package_upload|finalize_package_upload' then 'authenticated' else 'service_role' end);
  end loop;
end $$;
revoke execute on function public.package_upload_attempt(uuid, int) from service_role;

-- ---------------------------------------------------------------------------
-- Cierre de los atajos: el creador ya no escribe versiones ni paquetes finales.
-- ---------------------------------------------------------------------------
revoke insert on public.artifact_versions from anon, authenticated;
drop policy "Creador añade versiones" on public.artifact_versions;

drop policy "Creadores suben archivos de sus artefactos" on storage.objects;
create policy "Creadores suben archivos de sus artefactos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('artifact-media', 'artifact-demos')
    and (select public.can_publish())
    and (select public.storage_owner_folder(name))
  );

-- Y ya no cambia ninguno: el paquete final lo escribe el servidor, y las imágenes
-- y demos se sustituyen subiendo otro archivo. Las reglas de borrado y lectura
-- son las de 20261230000100 (B-01).
drop policy "Creadores gestionan archivos de sus artefactos" on storage.objects;
drop function public.storage_file_registered(text);
