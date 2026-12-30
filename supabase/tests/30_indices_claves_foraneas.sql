-- Cada clave foránea de public tiene un índice que empieza por sus columnas.
-- Sin él, borrar o cambiar la fila referida (p. ej. cerrar una cuenta) recorre
-- la tabla entera. Es el aviso «unindexed_foreign_keys» de Supabase, que también
-- da por buenos los índices parciales.
do $$
declare
  faltan text;
begin
  select string_agg(format('%s (%s)', c.conrelid::regclass, c.conname), ', ' order by c.conname)
    into faltan
    from pg_catalog.pg_constraint c
   where c.contype = 'f'
     and c.connamespace = 'public'::regnamespace
     and not exists (
       select 1 from pg_catalog.pg_index i
        where i.indrelid = c.conrelid
          and i.indisvalid
          and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] @> c.conkey
     );
  if faltan is not null then
    raise exception 'Claves foráneas sin índice: %', faltan;
  end if;
end;
$$;
