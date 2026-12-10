# Equipo interno y verificación en dos pasos

Roles internos (PRO-05) y verificación en dos pasos obligatoria para el equipo (IAM-04).

## Roles

| Rol        | Qué puede hacer                                                       | Dónde                                                |
| ---------- | --------------------------------------------------------------------- | ---------------------------------------------------- |
| Admin      | Todo, incluidos ajustes, usuarios, categorías, destacados y auditoría | `/admin`                                             |
| Moderación | Revisar productos y versiones, reportes y pruebas de compatibilidad   | `/admin`, `/admin/reportes`, `/admin/compatibilidad` |
| Soporte    | Bandeja de casos, notas internas, compartir con el creador            | `/admin/soporte`                                     |
| Finanzas   | Pedidos y reembolsos                                                  | `/admin/pedidos`                                     |

- Los concede el admin en **Usuarios → Equipo interno**, por usuario o correo, con caducidad opcional. Nadie puede cambiarse sus propios roles. Todo queda en la auditoría (`staff.grant`, `staff.revoke`).
- **Avisos por correo:** cada vez que se concede o se retira un rol, la persona afectada recibe un correo, y todos los admins también (incluido quien lo hizo, como acuse). Lo mismo al exigir o dejar de exigir la verificación en dos pasos. Si llega un aviso que nadie esperaba, revisa la **Auditoría** y retira el rol. Necesita los correos activos ([activar correos](activar-correos.md)).
- Un rol interno se suma a comprador o creador: una moderadora puede vender, pero **nadie revisa ni aprueba un producto propio**, tampoco el admin. Lo revisa otra persona del equipo.

## Activar la verificación en dos pasos (una sola vez)

1. En Supabase: **Authentication → Multi-Factor** → activa **TOTP (App Authenticator)** para alta y verificación.
2. En Glivik, con tu cuenta de admin: **Ajustes de la cuenta → Seguridad** → «Activar la verificación en dos pasos». Escanea el QR con tu app (Google Authenticator, 1Password, Authy…) y escribe el código.
3. En **Administración → Ajustes → Verificación en dos pasos del equipo**, marca «Exigir…» y guarda. Solo se deja activar desde una sesión ya verificada, para que no te quedes fuera.
4. Avisa al equipo: quien no la tenga, al entrar en la administración, va a la página de Seguridad para activarla.

Después de cada inicio de sesión, la administración pide el código de la app (página de Seguridad) antes de abrirse.

## Datos de cobro de los creadores

Si un creador tiene activada la verificación en dos pasos, Glivik se la pide en esa sesión antes de abrir su alta o su panel de Stripe (donde están sus datos bancarios). Sin verificación activada, no se le pide nada más: Stripe verifica por su cuenta los cambios de cuenta bancaria.

## Si alguien pierde el móvil

- Otra persona admin le quita el factor desde Supabase: **Authentication → Users → (persona) → Multi-Factor → eliminar**. Después vuelve a activarlo desde Seguridad.
- Si el único admin pierde el acceso: en Supabase (SQL Editor), `update public.platform_settings set staff_mfa_required = false;`, entra, vuelve a activar tu verificación y exígela de nuevo. Anótalo como incidente.
