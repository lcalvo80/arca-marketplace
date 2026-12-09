-- Especificación V2.0, POR-02 y MOD-03 (ADR 0008): matriz de compatibilidad.
--
-- * compatibility_targets: combinaciones que se prueban (cliente de Claude ×
--   plan × modo de importación). Las define el admin: la lista exacta depende
--   de la decisión D02 del responsable, así que no se siembra ninguna.
-- * compatibility_tests: cada prueba realizada sobre una versión concreta,
--   con el hash del ZIP probado. Solo se añaden; nunca se editan.
-- * El estado de cada combinación sale de la última prueba: probado, falla,
--   sin probar o caducado (más de N días; 30 por defecto, propuesta POR-02).
-- * Exigir compatibilidad probada para vender queda tras un interruptor,
--   apagado por defecto: también depende de D02.

create type public.compat_result as enum ('tested', 'failed');

alter table public.platform_settings
  add column compat_max_age_days integer not null default 30 check (compat_max_age_days between 1 and 365),
  add column compat_required_for_sale boolean not null default false;
comment on column public.platform_settings.compat_max_age_days is
  'Días tras los que una prueba de compatibilidad caduca (POR-02, propuesta de 30).';
comment on column public.platform_settings.compat_required_for_sale is
  'Interruptor (D02): si está activo, solo se vende lo que tiene al menos una combinación probada y vigente.';

create table public.compatibility_targets (
  id smallint generated always as identity primary key,
  client text not null check (char_length(trim(client)) between 2 and 60),
  plan text not null check (char_length(trim(plan)) between 2 and 60),
  import_mode text not null default '' check (char_length(import_mode) <= 80),
  active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  unique (client, plan, import_mode)
);

create table public.compatibility_tests (
  id bigint generated always as identity primary key,
  version_id uuid not null references public.artifact_versions (id) on delete cascade,
  target_id smallint not null references public.compatibility_targets (id) on delete restrict,
  result public.compat_result not null,
  -- MOD-03: el hash del ZIP probado tiene que ser el de la versión.
  zip_sha256 text not null check (zip_sha256 ~ '^[0-9a-f]{64}$'),
  notes text check (char_length(notes) <= 2000),
  evidence_url text check (evidence_url is null or evidence_url ~ '^https://'),
  minutes smallint check (minutes is null or minutes between 0 and 600),
  tester_id uuid references public.profiles (id) on delete set null,
  tested_at timestamptz not null default now()
);
create index compatibility_tests_version_idx on public.compatibility_tests (version_id, target_id, tested_at desc);

alter table public.compatibility_targets enable row level security;
alter table public.compatibility_tests enable row level security;

grant select on public.compatibility_targets to anon, authenticated;
create policy "Combinaciones visibles" on public.compatibility_targets
  for select to anon, authenticated using (true);

grant select on public.compatibility_tests to authenticated;
create policy "Pruebas: creador y admin" on public.compatibility_tests
  for select to authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.artifact_versions v
                where v.id = version_id and (select public.owns_artifact(v.artifact_id)))
  );

-- ---------------------------------------------------------------------------
-- Estado por combinación de una versión. Público solo para versiones visibles.
-- ---------------------------------------------------------------------------
create function public.version_compatibility(target uuid)
returns table (
  target_id smallint, client text, plan text, import_mode text,
  state text, tested_at timestamptz, notes text
)
language sql stable security definer set search_path = '' as $$
  select t.id, t.client, t.plan, t.import_mode,
         case
           when last.result is null then 'untested'
           when last.tested_at < now() - make_interval(days => s.compat_max_age_days) then 'stale'
           else last.result::text
         end,
         last.tested_at,
         case when last.result = 'failed' then last.notes end
    from public.compatibility_targets t
    cross join public.platform_settings s
    join public.artifact_versions v on v.id = target
    left join lateral (
      select ct.result, ct.tested_at, ct.notes
        from public.compatibility_tests ct
       where ct.version_id = v.id and ct.target_id = t.id
       order by ct.tested_at desc, ct.id desc limit 1
    ) last on true
   where t.active
     and (
       (v.review_status in ('approved', 'superseded') and public.can_view_artifact(v.artifact_id))
       or public.owns_artifact(v.artifact_id)
       or public.is_admin()
     )
   order by t.sort_order, t.client, t.plan, t.import_mode
$$;
grant execute on function public.version_compatibility(uuid) to anon, authenticated;

-- ¿Tiene la versión actual al menos una combinación probada y vigente?
create function public.artifact_has_valid_compat(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.artifact_versions v
      cross join lateral public.version_compatibility(v.id) c
     where v.artifact_id = target and v.is_current and c.state = 'tested'
  )
$$;

-- ---------------------------------------------------------------------------
-- Admin: combinaciones y pruebas (auditado).
-- ---------------------------------------------------------------------------
create function public.admin_save_compat_target(
  target smallint, client text, plan text, import_mode text, active boolean, sort_order smallint
) returns public.compatibility_targets
language plpgsql security definer set search_path = '' as $$
declare
  t public.compatibility_targets;
begin
  perform public.require_admin();
  if target is null then
    insert into public.compatibility_targets (client, plan, import_mode, active, sort_order)
    values (trim(client), trim(plan), coalesce(trim(import_mode), ''), coalesce(active, true), coalesce(sort_order, 0))
    returning * into t;
  else
    update public.compatibility_targets c
       set client = trim(admin_save_compat_target.client), plan = trim(admin_save_compat_target.plan),
           import_mode = coalesce(trim(admin_save_compat_target.import_mode), ''),
           active = coalesce(admin_save_compat_target.active, c.active),
           sort_order = coalesce(admin_save_compat_target.sort_order, c.sort_order)
     where c.id = target returning * into t;
    if t.id is null then
      raise exception 'Combinación no encontrada' using errcode = 'P0002';
    end if;
  end if;
  perform public.audit('compat.target.save', 'compatibility_target', t.id::text, to_jsonb(t));
  return t;
end;
$$;

create function public.admin_record_compat_test(
  target uuid, target_combo smallint, result public.compat_result,
  notes text default null, evidence_url text default null, minutes smallint default null
) returns public.compatibility_tests
language plpgsql security definer set search_path = '' as $$
declare
  v public.artifact_versions;
  r public.compatibility_tests;
begin
  perform public.require_admin();
  select * into v from public.artifact_versions where id = target;
  if v.id is null then
    raise exception 'Versión no encontrada' using errcode = 'P0002';
  end if;
  if v.review_status in ('rejected', 'withdrawn') then
    raise exception 'No se prueban versiones rechazadas o retiradas' using errcode = '22023';
  end if;
  -- MOD-03: quien creó el producto no registra sus propias pruebas.
  if exists (select 1 from public.artifacts a where a.id = v.artifact_id and a.creator_id = (select auth.uid())) then
    raise exception 'No puedes registrar pruebas de tu propio producto' using errcode = '42501';
  end if;
  if result = 'failed' and char_length(coalesce(trim(notes), '')) < 10 then
    raise exception 'Describe el fallo (10 caracteres como mínimo)' using errcode = '22023';
  end if;
  if not exists (select 1 from public.compatibility_targets where id = target_combo and active) then
    raise exception 'Combinación no válida' using errcode = '22023';
  end if;
  insert into public.compatibility_tests (version_id, target_id, result, zip_sha256, notes, evidence_url, minutes, tester_id)
  values (v.id, target_combo, result, v.sha256, nullif(trim(notes), ''), nullif(trim(evidence_url), ''), minutes, (select auth.uid()))
  returning * into r;
  perform public.audit('compat.test', 'artifact_version', v.id::text,
                       jsonb_build_object('target', target_combo, 'result', result, 'sha256', v.sha256));
  return r;
end;
$$;

create function public.admin_update_compat_settings(max_age_days integer, required_for_sale boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.platform_settings
     set compat_max_age_days = max_age_days, compat_required_for_sale = required_for_sale, updated_at = now()
   where id;
  perform public.audit('compat.settings', 'platform_settings', 'true',
                       jsonb_build_object('max_age_days', max_age_days, 'required_for_sale', required_for_sale));
end;
$$;

revoke execute on function public.admin_save_compat_target(smallint, text, text, text, boolean, smallint),
  public.admin_record_compat_test(uuid, smallint, public.compat_result, text, text, smallint),
  public.admin_update_compat_settings(integer, boolean),
  public.artifact_has_valid_compat(uuid)
  from public, anon;
grant execute on function public.admin_save_compat_target(smallint, text, text, text, boolean, smallint),
  public.admin_record_compat_test(uuid, smallint, public.compat_result, text, text, smallint),
  public.admin_update_compat_settings(integer, boolean)
  to authenticated;

-- ---------------------------------------------------------------------------
-- MOD-03: un moderador no aprueba su propio producto.
-- ---------------------------------------------------------------------------
-- Los triggers comprueban con auth.uid() quién decide; los cambios hechos por
-- el sistema (sin sesión) no se ven afectados.
create function public.artifacts_review_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status and old.status = 'pending_review'
     and new.status in ('approved', 'rejected')
     and new.creator_id = (select auth.uid()) then
    raise exception 'No puedes revisar tu propio producto' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger artifacts_review_guard before update of status on public.artifacts
  for each row execute function public.artifacts_review_guard();

create function public.artifact_versions_review_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.review_status = 'pending' and new.review_status in ('approved', 'rejected')
     and exists (select 1 from public.artifacts
                  where id = new.artifact_id and creator_id = (select auth.uid())) then
    raise exception 'No puedes revisar tu propio producto' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger artifact_versions_review_guard before update of review_status on public.artifact_versions
  for each row execute function public.artifact_versions_review_guard();

-- ---------------------------------------------------------------------------
-- Interruptor de venta: sin compatibilidad probada y vigente no hay pedido.
-- ---------------------------------------------------------------------------
create or replace function public.artifact_purchasable(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.artifacts a join public.profiles p on p.id = a.creator_id
     where a.id = target and a.status = 'approved' and a.price_cents > 0
       and p.stripe_account_id is not null and p.charges_enabled
  )
  and (
    not (select compat_required_for_sale from public.platform_settings)
    or public.artifact_has_valid_compat(target)
  )
$$;

create function public.orders_compat_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select compat_required_for_sale from public.platform_settings)
     and not public.artifact_has_valid_compat(new.artifact_id) then
    raise exception 'Este producto no tiene ahora mismo ninguna compatibilidad comprobada' using errcode = '22023';
  end if;
  return new;
end;
$$;
create trigger orders_compat_guard before insert on public.orders
  for each row execute function public.orders_compat_guard();
