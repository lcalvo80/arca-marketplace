-- C26 · Revisión de seguridad: el contenido del paquete no es público.
--
-- La regla «Versiones visibles» deja leer las versiones publicadas a cualquiera
-- (la ficha muestra el historial de cambios). Pero el permiso era de tabla
-- entera: un visitante sin cuenta podía leer por la API las guías del paquete
-- (PROMPT.md, TESTS.md, instrucciones), el manifiesto y la ruta del ZIP de un
-- artefacto de pago.
--
-- Ahora visitantes y usuarios solo leen las columnas públicas. El creador y
-- moderación leen las privadas con version_private_fields(); quien compró, con
-- my_library_item() (ya existente). Escribir no cambia: insertar, actualizar
-- y borrar siguen sujetos a las reglas de siempre.

revoke select on public.artifact_versions from anon, authenticated;
grant select (id, artifact_id, version, review_status, is_current, changelog_md,
              rejection_reason, reviewed_at, file_size, sha256, created_at)
  on public.artifact_versions to anon, authenticated;

-- Columnas privadas de las versiones de unos artefactos: solo las del creador
-- de cada uno, o todas para moderación. Lo ajeno no aparece (sin error).
create function public.version_private_fields(artifacts uuid[])
returns table (id uuid, file_path text, instructions_md text, prompt_md text,
               tests_md text, manifest_json jsonb)
language sql stable security definer set search_path = '' as $$
  select v.id, v.file_path, v.instructions_md, v.prompt_md, v.tests_md, v.manifest_json
    from public.artifact_versions v
    join public.artifacts a on a.id = v.artifact_id
   where v.artifact_id = any(artifacts)
     and (a.creator_id = (select auth.uid()) or (select public.has_staff('moderator')))
$$;
revoke execute on function public.version_private_fields(uuid[]) from public, anon;
grant execute on function public.version_private_fields(uuid[]) to authenticated;

-- Refuerzo: las funciones de administración ya rechazan por dentro a quien no
-- es del equipo, pero un visitante sin cuenta no tiene por qué poder llamarlas.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname like 'admin\_%'
  loop
    execute format('revoke execute on function %s from public, anon', f.sig);
  end loop;
end $$;
