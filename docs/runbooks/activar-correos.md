# Activar los correos

Hoy Arca no envía correos (salvo los de acceso, que envía Supabase). El primero preparado es **«Gracias por tu compra»**, que sale cuando Stripe confirma un pago. Sin configurar, se omite sin errores.

**Requisito:** un dominio propio. Resend solo envía desde dominios verificados, así que esto va después de comprar el dominio (ver [ADR 0003](../decisiones/0003-costes-minimos.md)).

## Pasos

1. Crea una cuenta en [resend.com](https://resend.com). El plan gratuito permite 3.000 correos al mes y 100 al día.
2. **Domains → Add domain** con tu dominio, y añade en tu proveedor de dominio los registros DNS que te indique. Espera a que aparezca como verificado.
3. **API Keys → Create API key** con permiso de envío (_Sending access_). Copia la clave (`re_…`).
4. En Vercel → **Settings → Environment Variables** (Preview y Development; Production tras «publica en producción»):

   | Nombre           | Valor                       |
   | ---------------- | --------------------------- |
   | `RESEND_API_KEY` | La clave `re_…`             |
   | `EMAIL_FROM`     | `Arca <hola@tudominio.com>` |

5. Vuelve a desplegar. La próxima compra de prueba enviará el correo.

**Ninguna clave se pega en el chat, en el código ni en un commit.**
