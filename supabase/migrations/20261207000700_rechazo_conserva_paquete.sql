-- Rechazar un artefacto ya no rechaza su paquete pendiente.
--
-- Antes, al rechazar un artefacto nuevo también se rechazaba su versión
-- pendiente. Si el motivo era la ficha (descripción, capturas...), el creador
-- la corregía y lo reenviaba, pero ya no quedaba ningún paquete que aprobar y
-- tenía que volver a subirlo sin necesidad. Ahora la versión sigue pendiente:
-- se aprueba junto con el artefacto, o el creador la sustituye si el problema
-- era el paquete. Las versiones nuevas de artefactos publicados se siguen
-- rechazando una a una con admin_review_version.

create or replace function public.admin_review_artifact(target uuid, approve boolean, reason text default null)
returns public.artifacts
language plpgsql security definer set search_path = '' as $$
declare
  a public.artifacts;
  pending uuid;
begin
  perform public.require_admin();
  select * into a from public.artifacts where id = target for update;
  if a.id is null then
    raise exception 'Artefacto no encontrado' using errcode = 'P0002';
  end if;
  if a.status <> 'pending_review' then
    raise exception 'El artefacto no está pendiente de revisión' using errcode = '22023';
  end if;
  if not approve and char_length(coalesce(trim(reason), '')) < 10 then
    raise exception 'Explica el motivo del rechazo (10 caracteres como mínimo)' using errcode = '22023';
  end if;

  -- La versión pendiente más reciente se decide junto con el artefacto.
  select id into pending from public.artifact_versions
   where artifact_id = target and review_status = 'pending'
   order by string_to_array(version, '.')::int[] desc limit 1;

  if approve then
    if pending is null and not exists (
      select 1 from public.artifact_versions where artifact_id = target and review_status = 'approved'
    ) then
      raise exception 'El artefacto no tiene ningún paquete que aprobar' using errcode = '22023';
    end if;
    if pending is not null then
      update public.artifact_versions
         set review_status = 'approved', reviewed_at = now(), rejection_reason = null
       where id = pending;
    end if;
    perform public.promote_latest_version(target);
    update public.artifacts set status = 'approved', rejection_reason = null
     where id = target returning * into a;
  else
    -- El paquete pendiente no se rechaza: si el problema era la ficha, el
    -- creador la corrige y lo reenvía; si era el paquete, lo sustituye.
    update public.artifacts set status = 'rejected', rejection_reason = trim(reason)
     where id = target returning * into a;
  end if;

  perform public.audit(case when approve then 'artifact.approve' else 'artifact.reject' end,
                       'artifact', target::text,
                       jsonb_build_object('reason', reason, 'version_id', case when approve then pending end));
  return a;
end;
$$;

-- Corrige los paquetes rechazados por este motivo en artefactos que nunca se
-- publicaron y no tienen otra versión: vuelven a estar pendientes.
update public.artifact_versions v
   set review_status = 'pending', reviewed_at = null, rejection_reason = null
 where v.review_status = 'rejected'
   and exists (select 1 from public.artifacts a
                where a.id = v.artifact_id and a.status in ('rejected', 'pending_review', 'draft'))
   and not exists (select 1 from public.artifact_versions o
                    where o.artifact_id = v.artifact_id and o.id <> v.id);
