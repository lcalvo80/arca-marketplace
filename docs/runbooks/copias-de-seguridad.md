# Runbook — Copias de seguridad de Supabase

## Qué hay hoy

- Supabase guarda copias diarias de la base de datos según el plan del proyecto. **Compruébalo en el proyecto de producción** (Supabase → _Database → Backups_): en el plan gratuito las copias son limitadas o no se pueden descargar, y la recuperación a un momento concreto (PITR) es un extra de pago.
- Los archivos de Storage **no** entran en esas copias.
- Las migraciones (`supabase/migrations/`) permiten recrear la estructura en cualquier momento, pero no los datos.

## Antes de abrir al público (decisión pendiente)

Elige una de estas opciones y apúntala aquí:

1. **Plan Pro de Supabase:** copias diarias de 7 días restaurables desde el panel. Lo más sencillo; tiene coste mensual.
2. **Copia propia semanal:** `supabase db dump --data-only` (con la contraseña de la base de datos) guardada cifrada fuera de Supabase. Sin coste, pero alguien tiene que vigilar que se hace y probar a restaurarla.

## Restaurar

1. Haz un [rollback](rollback.md) si el problema vino de un despliegue.
2. Supabase → _Database → Backups_ → elige la copia → **Restore**. Restaurar sobrescribe la base de datos entera: avisa antes y pon la web en pausa si hay compras en curso.
3. Después, comprueba en Stripe los pagos posteriores a la copia y reenvía sus eventos (ver [webhook caído](webhook-caido.md)) para recuperar los pedidos que falten.

## Probar la restauración

Al menos una vez antes del lanzamiento: restaura una copia de producción en un proyecto aparte y comprueba que la web funciona contra él.
