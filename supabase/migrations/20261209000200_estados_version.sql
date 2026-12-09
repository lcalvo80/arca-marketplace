-- Especificación V2.0, MOD-04 y PKG-04 (ADR 0008): estados de versión,
-- transiciones controladas, historial inmutable y retirada con vuelta a la
-- versión anterior.
--
-- «Subida» y «analizando» ocurren dentro de la subida: la fila se crea ya
-- analizada, en revisión (pending). Una carga bloqueada no crea fila (MOD-01).

-- Las versiones aprobadas que ya no son la actual pasan a «sustituida».
update public.artifact_versions v
   set review_status = 'superseded'
 where v.review_status = 'approved' and not v.is_current
   and exists (select 1 from public.artifact_versions c where c.artifact_id = v.artifact_id and c.is_current);

comment on column public.artifact_versions.rejection_reason is
  'Motivo del último cambio de estado con motivo: rechazo, cuarentena o retirada.';

-- ---------------------------------------------------------------------------
-- Historial de transiciones: solo se escribe por trigger y no se edita.
-- ---------------------------------------------------------------------------
create table public.artifact_version_events (
  id bigint generated always as identity primary key,
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  -- Sin clave ajena: el historial se conserva aunque se borre una versión pendiente.
  version_id uuid not null,
  version text not null,
  from_status public.review_status,
  to_status public.review_status not null,
  is_current boolean not null,
  actor_id uuid references public.profiles (id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);
create index artifact_version_events_version_idx
  on public.artifact_version_events (version_id, created_at);
create index artifact_version_events_artifact_idx
  on public.artifact_version_events (artifact_id, created_at desc);

alter table public.artifact_version_events enable row level security;
grant select on public.artifact_version_events to authenticated;
create policy "Historial de versiones: creador y admin" on public.artifact_version_events
  for select to authenticated
  using ((select public.owns_artifact(artifact_id)) or (select public.is_admin()));

-- Lo ya existente entra en el historial como punto de partida.
insert into public.artifact_version_events (artifact_id, version_id, version, from_status, to_status, is_current, reason, created_at)
select artifact_id, id, version, null, review_status, is_current, rejection_reason, coalesce(reviewed_at, created_at)
  from public.artifact_versions;

create function public.log_version_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE'
     and new.review_status = old.review_status and new.is_current = old.is_current then
    return null;
  end if;
  insert into public.artifact_version_events
    (artifact_id, version_id, version, from_status, to_status, is_current, actor_id, reason)
  values
    (new.artifact_id, new.id, new.version,
     case when tg_op = 'UPDATE' then old.review_status end,
     new.review_status, new.is_current, (select auth.uid()),
     case when new.review_status in ('rejected', 'quarantined', 'withdrawn')
          then new.rejection_reason end);
  return null;
end;
$$;

create trigger artifact_versions_log after insert or update of review_status, is_current
  on public.artifact_versions
  for each row execute function public.log_version_event();

-- ---------------------------------------------------------------------------
-- Transiciones permitidas (MOD-04). Nadie se las salta, tampoco el admin.
-- ---------------------------------------------------------------------------
create function public.version_transition_allowed(from_s public.review_status, to_s public.review_status)
returns boolean
language sql immutable set search_path = '' as $$
  select from_s = to_s or (from_s, to_s) in (
    ('pending'::public.review_status,     'approved'::public.review_status),
    ('pending',     'rejected'),
    ('pending',     'quarantined'),
    ('quarantined', 'pending'),
    ('quarantined', 'rejected'),
    ('quarantined', 'withdrawn'),
    ('approved',    'superseded'),
    ('approved',    'withdrawn'),
    ('superseded',  'approved'),
    ('superseded',  'withdrawn')
  )
$$;

create function public.artifact_versions_transition() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not public.version_transition_allowed(old.review_status, new.review_status) then
    raise exception 'Cambio de estado no permitido: % → %', old.review_status, new.review_status
      using errcode = '23514';
  end if;
  -- PKG-04: el paquete de una versión revisada no se sustituye nunca.
  if old.review_status <> 'pending'
     and (new.file_path, new.sha256, new.file_size) is distinct from (old.file_path, old.sha256, old.file_size) then
    raise exception 'El paquete de una versión revisada no se puede cambiar: sube una versión nueva'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger artifact_versions_transition before update on public.artifact_versions
  for each row execute function public.artifact_versions_transition();

-- El público ve las versiones aprobadas y las sustituidas (historial de cambios).
drop policy "Versiones visibles" on public.artifact_versions;
create policy "Versiones visibles" on public.artifact_versions
  for select to anon, authenticated
  using (
    (review_status in ('approved', 'superseded') and (select public.can_view_artifact(artifact_id)))
    or (select public.owns_artifact(artifact_id))
    or (select public.is_admin())
  );

-- ---------------------------------------------------------------------------
-- Puntero de versión actual: siempre la aprobada o sustituida más alta.
-- Bloquea el artefacto, así dos aprobaciones a la vez no dejan dos actuales.
-- ---------------------------------------------------------------------------
create or replace function public.promote_latest_version(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  latest uuid;
begin
  perform 1 from public.artifacts where id = target for update;
  select id into latest from public.artifact_versions
   where artifact_id = target and review_status in ('approved', 'superseded')
   order by string_to_array(version, '.')::int[] desc, created_at desc limit 1;
  -- La actual anterior deja de serlo y, si estaba aprobada, queda sustituida.
  update public.artifact_versions
     set is_current = false,
         review_status = case when review_status = 'approved' then 'superseded'::public.review_status
                              else review_status end
   where artifact_id = target and id is distinct from latest
     and (is_current or review_status = 'approved');
  if latest is null then return; end if;
  update public.artifact_versions set review_status = 'approved', is_current = true
   where id = latest and not (review_status = 'approved' and is_current);
end;
$$;

-- ---------------------------------------------------------------------------
-- Cuarentena, liberación y retirada (MOD-02, MOD-04, PKG-04, LIB-05).
-- ---------------------------------------------------------------------------
create function public.admin_move_version(target uuid, to_status public.review_status, reason text)
returns public.artifact_versions
language plpgsql security definer set search_path = '' as $$
declare
  v public.artifact_versions;
  a public.artifacts;
begin
  perform public.require_admin();
  if to_status not in ('quarantined', 'withdrawn', 'pending', 'rejected') then
    raise exception 'Usa la revisión para aprobar o rechazar una versión en revisión' using errcode = '22023';
  end if;
  if char_length(coalesce(trim(reason), '')) < 10 then
    raise exception 'Explica el motivo (10 caracteres como mínimo)' using errcode = '22023';
  end if;
  select * into v from public.artifact_versions where id = target;
  if v.id is null then
    raise exception 'Versión no encontrada' using errcode = 'P0002';
  end if;
  select * into a from public.artifacts where id = v.artifact_id for update;
  select * into v from public.artifact_versions where id = target for update;
  -- Desde revisión solo se aparta a cuarentena; rechazar es cosa de la revisión.
  if to_status in ('pending', 'rejected') and v.review_status <> 'quarantined' then
    raise exception 'Solo se libera o se rechaza así una versión en cuarentena' using errcode = '22023';
  end if;
  if not public.version_transition_allowed(v.review_status, to_status) or v.review_status = to_status then
    raise exception 'Cambio de estado no permitido: % → %', v.review_status, to_status using errcode = '23514';
  end if;

  update public.artifact_versions
     set review_status = to_status,
         is_current = false,
         reviewed_at = now(),
         rejection_reason = case when to_status = 'pending' then null else trim(reason) end
   where id = target returning * into v;

  if to_status = 'withdrawn' and a.status = 'approved' then
    -- Vuelve a la versión segura anterior; si no queda ninguna, el artefacto
    -- sale del catálogo y deja de venderse.
    perform public.promote_latest_version(a.id);
    if not exists (select 1 from public.artifact_versions where artifact_id = a.id and is_current) then
      update public.artifacts set status = 'archived', rejection_reason = trim(reason) where id = a.id;
    end if;
    select * into v from public.artifact_versions where id = target;
  end if;

  perform public.audit('version.' || to_status::text, 'artifact_version', target::text,
                       jsonb_build_object('artifact_id', v.artifact_id, 'version', v.version, 'reason', trim(reason)));
  return v;
end;
$$;

revoke execute on function public.admin_move_version(uuid, public.review_status, text) from public, anon;
grant execute on function public.admin_move_version(uuid, public.review_status, text) to authenticated;
