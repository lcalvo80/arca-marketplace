-- C38 · E02 (documento de demos §14): registro de los paquetes rechazados.
--
-- Hasta ahora, un paquete que no pasaba el análisis se borraba sin dejar rastro:
-- solo quedaban registrados los aceptados (`artifact_versions`). E02 pide que
-- el rechazo también quede guardado con su huella y su resultado.
--
-- Se guarda solo lo necesario para moderar: nombre y tamaño del archivo subido,
-- su huella SHA-256, en qué paso se rechazó y los avisos del análisis. El
-- archivo en sí no se guarda (se borra como antes). El registro no se puede
-- cambiar ni borrar desde la web; si se borra el borrador, el registro queda
-- sin artefacto para que moderación siga viendo los intentos del creador.

create table public.package_rejections (
  id bigint generated always as identity primary key,
  artifact_id uuid references public.artifacts (id) on delete set null,
  creator_id uuid not null references public.profiles (id) on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 255),
  file_size bigint not null check (file_size >= 0),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  -- validacion: análisis del archivo (zip slip, cifrado, ejecutables…);
  -- formato: no es un .zip del formato V2; montaje: faltan archivos o el
  -- manifiesto no cuadra al generar el paquete final (PKG-01, PKG-02).
  stage text not null check (stage in ('validacion', 'formato', 'montaje')),
  findings jsonb not null default '[]'::jsonb check (
    jsonb_typeof(findings) = 'array' and jsonb_array_length(findings) <= 50
  ),
  created_at timestamptz not null default now()
);

create index package_rejections_artifact_idx on public.package_rejections (artifact_id, created_at desc);
create index package_rejections_creator_idx on public.package_rejections (creator_id, created_at desc);

-- Sin acceso directo: se escribe y se lee solo con las dos funciones de abajo.
alter table public.package_rejections enable row level security;
revoke all on public.package_rejections from anon, authenticated;

-- Lo llama el servidor con la sesión del creador cuando rechaza su paquete.
create function public.record_package_rejection(
  target uuid,
  file_name text,
  file_size bigint,
  sha256 text,
  stage text,
  findings jsonb
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null or not exists (
    select 1 from public.artifacts a where a.id = target and a.creator_id = me
  ) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501';
  end if;
  -- Freno a quien llame a la función a mano en bucle (la subida ya tiene su límite).
  if (select count(*) from public.package_rejections r
       where r.creator_id = me and r.created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Demasiados paquetes rechazados en una hora' using errcode = '54000';
  end if;
  insert into public.package_rejections (artifact_id, creator_id, file_name, file_size, sha256, stage, findings)
  values (target, me, left(file_name, 255), file_size, lower(sha256), stage,
          case when jsonb_typeof(findings) = 'array'
               then (select coalesce(jsonb_agg(f), '[]'::jsonb)
                       from (select f from jsonb_array_elements(findings) with ordinality as e(f, n)
                              where n <= 50) x)
               else '[]'::jsonb end);
end;
$$;

-- Rechazos de un artefacto, del más reciente al más antiguo. Los ve su
-- creador y moderación (salvo en su propio producto); nadie más.
create function public.package_rejections_for(target uuid)
returns table (
  id bigint,
  created_at timestamptz,
  file_name text,
  file_size bigint,
  sha256 text,
  stage text,
  findings jsonb
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (
    public.moderates(target)
    or exists (select 1 from public.artifacts a
                where a.id = target and a.creator_id = (select auth.uid()))
  ) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501';
  end if;
  return query
    select r.id, r.created_at, r.file_name, r.file_size, r.sha256, r.stage, r.findings
      from public.package_rejections r
     where r.artifact_id = target
     order by r.created_at desc, r.id desc
     limit 50;
end;
$$;

revoke execute on function public.record_package_rejection(uuid, text, bigint, text, text, jsonb) from public;
revoke execute on function public.package_rejections_for(uuid) from public;
grant execute on function public.record_package_rejection(uuid, text, bigint, text, text, jsonb) to authenticated;
grant execute on function public.package_rejections_for(uuid) to authenticated;
