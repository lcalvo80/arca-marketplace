# Activar los correos

Glivik tiene preparados estos correos. Sin configurar, se omiten sin errores y la web funciona igual.

| Correo                                | Cuándo sale                                                          | A quién                                     |
| ------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------- |
| Bienvenida                            | La primera vez que alguien entra                                     | Al usuario                                  |
| Enlace para entrar / confirmar correo | Al pedir acceso                                                      | Al usuario (lo envía Supabase)              |
| Gracias por tu compra                 | Cuando Stripe confirma el pago                                       | Al comprador                                |
| Has hecho una venta                   | Cuando Stripe confirma el pago                                       | Al creador                                  |
| Aprobado / necesita cambios           | Cuando el admin revisa un artefacto o una versión                    | Al creador                                  |
| Versión nueva                         | Cuando se aprueba una versión                                        | A quien pulsó «Avísame de versiones nuevas» |
| Resumen semanal                       | Los lunes a las 7:00 (hora de Madrid), si hubo ventas o valoraciones | Al creador (puede desactivarlo en su panel) |

Las plantillas están en `src/emails/` (React Email) y llevan el aviso «Glivik no está afiliada ni respaldada por Anthropic».

**Requisito:** un dominio propio. Resend solo envía desde dominios verificados, así que esto va después de comprar el dominio (ver [ADR 0003](../decisiones/0003-costes-minimos.md)).

## 1. Resend

1. Crea una cuenta en [resend.com](https://resend.com). El plan gratuito permite 3.000 correos al mes y 100 al día.
2. **Domains → Add domain** con tu dominio, y añade en tu proveedor de dominio los registros DNS que te indique. Espera a que aparezca como verificado.
3. **API Keys → Create API key** con permiso de envío (_Sending access_). Copia la clave (`re_…`).

## 2. Variables en Vercel

En Vercel → **Settings → Environment Variables** (Preview y Development; Production tras «publica en producción»):

| Nombre                | Valor                                                                                               |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`      | La clave `re_…`                                                                                     |
| `EMAIL_FROM`          | `Glivik <hola@glivik.com>`                                                                          |
| `SUPABASE_SECRET_KEY` | La clave secreta de Supabase (la misma que usan los pagos). Sirve para saber a qué correo escribir. |
| `CRON_SECRET`         | Una cadena aleatoria de 32 caracteres o más. Protege la ruta del resumen semanal.                   |

Vuelve a desplegar.

## 3. Enlace para entrar (Supabase)

Supabase envía los correos de acceso. Por defecto usa su propio servidor, que solo permite **2 correos por hora**: suficiente para probar, no para lanzar.

1. Supabase → **Authentication → Emails → SMTP Settings** → activa _Custom SMTP_ con los datos de Resend: host `smtp.resend.com`, puerto `465`, usuario `resend`, contraseña la clave `re_…`, remitente el mismo de `EMAIL_FROM`.
2. **Authentication → Emails → Templates**: pega en «Magic Link» el contenido de `supabase/templates/magic-link.html` (asunto «Tu enlace para entrar en Glivik») y en «Confirm signup» el de `supabase/templates/confirmation.html` (asunto «Confirma tu correo en Glivik»). Supabase solo deja cambiar las plantillas después del paso 1 (en el plan gratuito con su servidor por defecto no se puede).

Si cambias el diseño de esas plantillas, regenera los archivos con `pnpm email:templates`.

El enlace de las plantillas va directo a `/auth/confirm` con un `token_hash` (no usa `{{ .ConfirmationURL }}`). Así funciona aunque el correo se abra en otro navegador distinto del que pidió el enlace, como pasa a menudo en el móvil. Si Supabase sigue con su plantilla por defecto, el enlace solo funciona en el mismo navegador.

## 4. Resumen semanal

`vercel.json` programa la llamada (sección `schedules`). En producción se activa sola; en Preview queda desactivada. Para probarla a mano en Vercel: **Project → Schedules → resumen-semanal → Run Schedule**.

**Ninguna clave se pega en el chat, en el código ni en un commit.**
