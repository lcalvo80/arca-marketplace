-- Lo que la copia estándar de Supabase no incluye: los disparadores y las
-- reglas de acceso que Glivik añade a los esquemas auth y storage. Devuelve el
-- SQL que los vuelve a crear, en una sola celda.
select E'set search_path = public, extensions;\n' || coalesce(string_agg(stmt, E'\n' order by stmt), '') as sql from (
  select pg_get_triggerdef(t.oid) || ';' as stmt
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p on p.oid = t.tgfoid
   where n.nspname in ('auth', 'storage') and not t.tgisinternal
     and p.pronamespace = 'public'::regnamespace
  union all
  select format('create policy %I on %I.%I as %s for %s to %s%s%s;',
                policyname, schemaname, tablename, permissive, cmd,
                (select string_agg(quote_ident(r), ', ') from unnest(roles) r),
                coalesce(' using (' || qual || ')', ''), coalesce(' with check (' || with_check || ')', ''))
    from pg_policies where schemaname in ('auth', 'storage')
) x;
