-- El servidor (clave secreta, rol service_role) no podía leer pedidos, artefactos ni
-- perfiles: desde 2026 Supabase ya no da permisos solos a las tablas nuevas.
-- Por eso no salían la confirmación de compra ni el aviso de venta, y fallaba
-- leer la cuenta de cobros del creador. Solo lectura: los cambios siguen
-- pasando por funciones que comprueban las reglas.
grant select on public.orders, public.artifacts, public.profiles to service_role;
