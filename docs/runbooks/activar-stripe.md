# Activar los pagos con Stripe

Guía para el responsable, para cuando quieras abrir las ventas. **Hoy no hace falta hacer nada**: sin claves, Arca funciona con los pagos apagados. Lo gratis se puede conseguir y los botones de compra explican que las compras llegan pronto.

**Ninguna clave se pega en el chat, en el código ni en un commit**: van a las variables de entorno de Vercel.

Antes de cobrar dinero real, revisa con un asesor fiscal la [decisión sobre IVA y comisión](../decisiones/0005-iva-y-comision.md).

## Coste

Stripe no tiene cuota fija: cobra una comisión por cada pago (en Europa, alrededor del 1,5 % + 0,25 € con tarjetas europeas) y una pequeña cantidad por cada creador activo con cobros en Connect. Stripe Tax cobra un porcentaje por transacción. Consulta los precios actuales en stripe.com/es/pricing antes de activarlo.

## 1. Cuenta de Stripe en modo prueba

1. Crea la cuenta en [dashboard.stripe.com](https://dashboard.stripe.com/register). El modo prueba (_test mode_) no cobra nada.
2. **Connect → Empezar**: elige que la plataforma cobra y paga a los vendedores, con cuentas **Express**.
3. En **Connect → Ajustes**, pon el nombre «Arca» y tu marca para la pantalla de alta de los creadores.

## 2. Claves y webhooks

1. **Desarrolladores → Claves de API**: copia la **clave secreta** (`sk_test_…`).
2. **Desarrolladores → Webhooks → Añadir endpoint**, dos veces, con la misma URL `https://<tu-web-de-dev>/api/webhooks/stripe`:
   - **Eventos de tu cuenta:** `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`. Copia su secreto de firma (`whsec_…`).
   - **Eventos de cuentas conectadas (Connect):** `account.updated`, `payout.failed`. Copia su secreto de firma.
3. Las webs de prueba de Vercel tienen protección de acceso. Para que Stripe pueda llamarlas, añade a la URL del webhook `?x-vercel-protection-bypass=<secreto>`, con el secreto de **Vercel → Settings → Deployment Protection → Protection Bypass for Automation**.

## 3. Variables en Vercel

Vercel → proyecto → **Settings → Environment Variables**, solo en **Preview** y **Development** mientras pruebas:

| Nombre                          | Valor                                                  |
| ------------------------------- | ------------------------------------------------------ |
| `STRIPE_SECRET_KEY`             | La clave secreta `sk_test_…`                           |
| `STRIPE_WEBHOOK_SECRET`         | El `whsec_…` de los eventos de tu cuenta               |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | El `whsec_…` de los eventos de Connect                 |
| `SUPABASE_SECRET_KEY`           | Supabase → Project Settings → API Keys → `sb_secret_…` |
| `STRIPE_AUTOMATIC_TAX`          | Déjalo vacío hasta activar Stripe Tax (paso 5)         |
| `CHECKOUT_ENABLED`              | `1` para abrir las compras (ver nota)                  |

> **Nota.** Con las claves puestas pero sin `CHECKOUT_ENABLED=1`, los webhooks y los reembolsos funcionan, pero no se pueden iniciar compras nuevas. En **Preview** puedes ponerlo a `1` para probar. En **Production** solo se activa cuando el abogado y el asesor fiscal den el visto bueno (V2.0: POR-06, PAY-06, GATE-06; [ADR 0008](../decisiones/0008-especificacion-v2.md)).

Vuelve a desplegar `dev` para que se apliquen.

## 4. Probar el circuito completo

1. Con una cuenta de creador, entra en **Panel → Cobros → Dar de alta mis cobros**. En modo prueba, Stripe acepta datos ficticios (usa sus botones de «datos de prueba»).
2. Al volver, la página muestra los pasos completados. Publica un artefacto de pago.
3. Con otra cuenta, cómpralo: marca la casilla de desistimiento y paga con la tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
4. Debes llegar a «¡Gracias por tu compra!» y ver «Ya es tuyo» en el artefacto. El creador ve la venta en **Panel → Ventas**.
5. Reembolso: en Stripe, abre el pago → **Reembolsar**, marcando «Revertir la transferencia» y «Reembolsar la comisión». El comprador pierde el acceso y la venta se descuenta.

En local, el mismo circuito funciona con la [Stripe CLI](https://docs.stripe.com/stripe-cli): `stripe listen --forward-to localhost:3000/api/webhooks/stripe` (te da un `whsec_…` temporal para `STRIPE_WEBHOOK_SECRET`).

## 5. Impuestos (Stripe Tax)

Después de hablar con el asesor fiscal: **Stripe → Tax → Empezar**, registra a Arca donde corresponda (p. ej. España y la ventanilla única OSS de la UE) y pon `STRIPE_AUTOMATIC_TAX=1`. A partir de ahí el pago pide la dirección de facturación, acepta NIF de empresa y Stripe calcula el IVA incluido en el precio.

## 6. Producción

Solo tras la orden «publica en producción»: repite los pasos 2 a 5 en **modo live** (claves `sk_live_…`), con la URL de producción y las variables en **Production**. Stripe revisará la cuenta de la plataforma antes de permitir cobros reales.
