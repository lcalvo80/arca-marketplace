-- Fase 2 · Categorías iniciales (todos los entornos). El admin podrá editarlas desde el panel.
insert into public.categories (slug, name_es, name_en, icon, sort_order) values
  ('productividad', 'Productividad', 'Productivity', 'list-checks', 1),
  ('educacion', 'Educación', 'Education', 'graduation-cap', 2),
  ('negocio', 'Negocio y finanzas', 'Business & finance', 'briefcase', 3),
  ('marketing', 'Marketing y contenido', 'Marketing & content', 'megaphone', 4),
  ('datos', 'Datos y gráficos', 'Data & charts', 'chart-column', 5),
  ('diseno', 'Diseño', 'Design', 'palette', 6),
  ('desarrollo', 'Desarrollo', 'Development', 'code', 7),
  ('juegos', 'Juegos', 'Games', 'gamepad-2', 8),
  ('salud', 'Salud y bienestar', 'Health & wellbeing', 'heart-pulse', 9),
  ('utilidades', 'Utilidades', 'Utilities', 'wrench', 10)
on conflict (slug) do nothing;
