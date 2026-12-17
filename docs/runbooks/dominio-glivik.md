# Dominio glivik.com

El dominio ya está añadido al proyecto en Vercel (`glivik.com` y `www.glivik.com`, que redirige al primero). Faltan estos pasos, en este orden.

## 1. DNS en Hostinger

Hostinger → **Dominios → glivik.com → DNS / Nameservers → Registros DNS**:

| Acción | Tipo  | Nombre | Valor                                 |
| ------ | ----- | ------ | ------------------------------------- |
| Borrar | A     | `@`    | `2.57.91.91` (la página de aparcado)  |
| Borrar | CNAME | `www`  | el que tenga Hostinger, si existe     |
| Añadir | A     | `@`    | `216.198.79.1`                        |
| Añadir | CNAME | `www`  | `5451076a118ad555.vercel-dns-017.com` |

Deja el TTL por defecto. Tarda entre unos minutos y unas horas. Vercel → **Settings → Domains** pasa a «Valid Configuration» y crea el certificado HTTPS él solo.

No cambies los _nameservers_: así el correo y los demás registros siguen en Hostinger.

## 2. Correo con Resend

Resend → **Domains → Add domain** → `glivik.com`. Añade en Hostinger los registros que te muestre (MX, TXT de SPF y DKIM). Cuando salga «Verified», en Vercel pon `EMAIL_FROM` = `Glivik <hola@glivik.com>` ([activar correos](activar-correos.md)).

## 3. Al publicar en producción

Solo después de la orden «publica en producción»:

1. Vercel → **Environment Variables** → Production: `NEXT_PUBLIC_SITE_URL` = `https://glivik.com`.
2. Supabase → **Authentication → URL Configuration**: _Site URL_ `https://glivik.com` y añade `https://glivik.com/auth/callback` y `https://glivik.com/auth/confirm` a _Redirect URLs_ (deja las de prueba). Sin `/auth/confirm`, los enlaces de acceso por correo no funcionan.
3. Stripe (modo real) → **Webhooks**: `https://glivik.com/api/webhooks/stripe` y `https://glivik.com/api/webhooks/stripe-v2` ([activar Stripe](activar-stripe.md)).
4. Si usas login con Google o GitHub: pon `https://glivik.com` como página de inicio en sus apps OAuth.
5. Supabase → **Emails → Templates**: pega de nuevo `supabase/templates/magic-link.html` y `confirmation.html` (ya dicen «Glivik»).

Hasta entonces, la web de pruebas sigue en la dirección de Vercel de la rama `dev`.
