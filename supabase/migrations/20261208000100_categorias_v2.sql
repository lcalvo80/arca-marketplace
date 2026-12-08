-- Especificación V2.0, PRO-04 (ADR 0008): siete categorías iniciales.
-- productividad, negocios, automatización, educación, diseño, desarrollo y utilidades.
-- Los artefactos de las categorías que desaparecen pasan a la más cercana antes de borrarlas.

-- «Negocio y finanzas» pasa a ser «Negocios».
update public.categories
   set slug = 'negocios', name_es = 'Negocios', name_en = 'Business', icon = 'briefcase'
 where slug = 'negocio';

insert into public.categories (slug, name_es, name_en, icon)
values ('negocios', 'Negocios', 'Business', 'briefcase'),
       ('automatizacion', 'Automatización', 'Automation', 'workflow')
on conflict (slug) do nothing;

-- Mover los artefactos de las categorías retiradas.
update public.artifacts a
   set category_id = (select id from public.categories where slug = m.destino)
  from (values ('marketing', 'negocios'),
               ('datos', 'utilidades'),
               ('juegos', 'educacion'),
               ('salud', 'productividad')) as m (origen, destino)
 where a.category_id = (select id from public.categories where slug = m.origen)
   and exists (select 1 from public.categories where slug = m.destino);

delete from public.categories c
 where c.slug in ('marketing', 'datos', 'juegos', 'salud')
   and not exists (select 1 from public.artifacts a where a.category_id = c.id);

-- Orden de la especificación.
update public.categories c
   set sort_order = o.pos
  from (values ('productividad', 1), ('negocios', 2), ('automatizacion', 3),
               ('educacion', 4), ('diseno', 5), ('desarrollo', 6), ('utilidades', 7))
       as o (slug, pos)
 where c.slug = o.slug;

insert into public.audit_log (action, entity, entity_id, metadata)
values ('category.migrate_v2', 'category', null,
        jsonb_build_object('spec', 'V2.0 PRO-04',
                           'retired', jsonb_build_array('marketing', 'datos', 'juegos', 'salud')));
