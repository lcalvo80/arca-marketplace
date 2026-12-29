-- SOLO para el Supabase local de las pruebas de navegador: permisos que usan las
-- pruebas para preparar y comprobar datos, no la app. Nunca se aplica en la nube.
-- No añadas aquí permisos que necesite la app: van en una migración.
grant insert, update on public.artifacts to service_role;
grant update on public.profiles to service_role;
grant select, insert, update on public.artifact_versions to service_role;
grant select, insert on public.artifact_media, public.entitlements, public.downloads to service_role;
grant select on public.package_rejections, public.waitlist_survey to service_role;
grant select, delete on public.categories, public.compatibility_targets,
  public.compatibility_tests to service_role;
grant select, update on public.platform_settings to service_role;
-- Los disparadores de artifacts y artifact_versions comprueban quién modera.
grant execute on function public.moderates(uuid), public.has_staff(public.staff_role)
  to service_role;
