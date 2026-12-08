-- Datos de ejemplo SOLO para desarrollo (arca-dev y local). Nunca en producción.
-- Todo es ficticio. Se puede ejecutar varias veces sin duplicar nada.

-- 3 creadores de prueba (el trigger crea su perfil como buyer).
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000001', 'authenticated', 'authenticated',
   'lucia.demo@example.com', '', now(), '{"user_name": "lucia_demo", "full_name": "Lucía (demo)"}'),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000002', 'authenticated', 'authenticated',
   'marco.demo@example.com', '', now(), '{"user_name": "marco_demo", "full_name": "Marco (demo)"}'),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-000000000003', 'authenticated', 'authenticated',
   'ines.demo@example.com', '', now(), '{"user_name": "ines_demo", "full_name": "Inés (demo)"}')
on conflict (id) do nothing;

update public.profiles
   set role = 'creator',
       creator_since = coalesce(creator_since, now()),
       is_founding_creator = true,
       creator_agreement_at = coalesce(creator_agreement_at, now()),
       bio = coalesce(bio, 'Cuenta de demostración para desarrollo.')
 where id in (
   '00000000-0000-4000-a000-000000000001',
   '00000000-0000-4000-a000-000000000002',
   '00000000-0000-4000-a000-000000000003'
 );

-- 20 artefactos aprobados repartidos entre categorías, gratis y de pago.
insert into public.artifacts
  (creator_id, slug, title, tagline, description_md, category_id, tags, price_cents, license_type, status)
select
  ('00000000-0000-4000-a000-00000000000' || (1 + (n % 3)))::uuid,
  d.slug,
  d.title,
  d.tagline,
  '## Qué hace' || E'\n\n' || d.tagline || E'\n\n' || 'Artefacto de demostración para desarrollo.',
  (select id from public.categories where slug = d.category),
  d.tags,
  d.price_cents,
  d.license::public.license_type,
  'approved'
from (values
  (1, 'planificador-semanal', 'Planificador semanal', 'Organiza tu semana en bloques y revisa el avance.', 'productividad', array['agenda', 'tareas'], 0, 'personal'),
  (2, 'tarjetas-de-estudio', 'Tarjetas de estudio', 'Crea tarjetas de repaso a partir de tus apuntes.', 'educacion', array['estudio', 'memoria'], 490, 'personal'),
  (3, 'calculadora-de-precios', 'Calculadora de precios', 'Calcula márgenes, IVA y precio final en segundos.', 'negocios', array['precios', 'iva'], 900, 'commercial'),
  (4, 'calendario-editorial', 'Calendario editorial', 'Planifica publicaciones por canal y semana.', 'productividad', array['redes', 'contenido'], 1200, 'commercial'),
  (5, 'panel-de-ventas', 'Panel de ventas', 'Sube un CSV y obtén gráficos de ventas al momento.', 'utilidades', array['csv', 'gráficos'], 1500, 'commercial'),
  (6, 'generador-de-paletas', 'Generador de paletas', 'Paletas de color accesibles con contraste comprobado.', 'diseno', array['color', 'accesibilidad'], 0, 'personal'),
  (7, 'probador-de-regex', 'Probador de regex', 'Prueba expresiones regulares con ejemplos en vivo.', 'desarrollo', array['regex', 'texto'], 0, 'personal'),
  (8, 'sopa-de-letras', 'Sopa de letras', 'Genera sopas de letras imprimibles con tus palabras.', 'educacion', array['puzle', 'imprimible'], 300, 'personal'),
  (9, 'registro-de-habitos', 'Registro de hábitos', 'Marca tus hábitos diarios y mira tu racha.', 'productividad', array['hábitos', 'rachas'], 0, 'personal'),
  (10, 'conversor-de-unidades', 'Conversor de unidades', 'Convierte medidas de cocina, distancia y peso.', 'utilidades', array['conversión'], 0, 'personal'),
  (11, 'tablero-kanban', 'Tablero kanban', 'Tablero de tareas con columnas y arrastrar y soltar.', 'productividad', array['kanban', 'equipo'], 700, 'commercial'),
  (12, 'quiz-de-idiomas', 'Quiz de idiomas', 'Preguntas rápidas de vocabulario con puntuación.', 'educacion', array['idiomas', 'quiz'], 0, 'personal'),
  (13, 'plan-de-negocio', 'Plan de negocio guiado', 'Rellena un plan de negocio paso a paso.', 'negocios', array['emprender', 'plantilla'], 1900, 'commercial'),
  (14, 'generador-de-titulares', 'Generador de titulares', 'Ideas de titulares a partir de un tema.', 'negocios', array['copy', 'ideas'], 500, 'personal'),
  (15, 'mapa-de-calor', 'Mapa de calor', 'Visualiza datos por días y horas en un mapa de calor.', 'utilidades', array['visualización'], 800, 'commercial'),
  (16, 'mockup-de-movil', 'Mockup de móvil', 'Coloca tus capturas dentro de un marco de móvil.', 'diseno', array['mockup', 'presentación'], 600, 'commercial'),
  (17, 'formateador-json', 'Formateador JSON', 'Valida y ordena JSON con resaltado de errores.', 'desarrollo', array['json', 'validación'], 0, 'personal'),
  (18, 'memoria-de-parejas', 'Memoria de parejas', 'Juego de memoria con temas personalizables.', 'educacion', array['memoria', 'niños'], 0, 'personal'),
  (19, 'temporizador-pomodoro', 'Temporizador pomodoro', 'Trabaja por intervalos con pausas y estadísticas.', 'productividad', array['concentración'], 250, 'personal'),
  (20, 'divisor-de-gastos', 'Divisor de gastos', 'Reparte gastos de grupo y calcula quién debe a quién.', 'utilidades', array['viajes', 'gastos'], 0, 'personal')
) as d (n, slug, title, tagline, category, tags, price_cents, license)
on conflict (slug) do nothing;

-- Destacados y ventas ficticias para que la portada tenga orden (solo desarrollo).
update public.artifacts
   set featured = slug in ('panel-de-ventas', 'tablero-kanban', 'generador-de-paletas', 'plan-de-negocio', 'temporizador-pomodoro', 'probador-de-regex'),
       sales_count = case slug
         when 'planificador-semanal' then 42 when 'panel-de-ventas' then 31 when 'formateador-json' then 27
         when 'tablero-kanban' then 19 when 'calculadora-de-precios' then 12 when 'generador-de-paletas' then 9
         else sales_count end
 where creator_id in (
   '00000000-0000-4000-a000-000000000001',
   '00000000-0000-4000-a000-000000000002',
   '00000000-0000-4000-a000-000000000003'
 );
