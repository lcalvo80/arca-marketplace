# Activar los pagos con Stripe

Guía para el responsable, para cuando quieras abrir las ventas. **Hoy no hace falta hacer nada**: sin claves, Glivik funciona con los pagos apagados. Lo gratis se puede conseguir y los botones de compra explican que las compras llegan pronto.

**Ninguna clave se pega en el chat, en el código ni en un commit**: van a las variables de entorno de Vercel.

Antes de cobrar dinero real, revisa con un asesor fiscal la [decisión sobre IVA y comisión](../decisiones/0005-iva-y-comision.md).

## Coste

Stripe no tiene cuota fija: cobra una comisión por cada pago (en Europa, alrededor del 1,5 % + 0,25 € con tarjetas europeas) y una pequeña cantidad por cada creador activo con cobros en Connect. Stripe Tax cobra un porcentaje por transacción. Consulta los precios actuales en stripe.com/es/pricing antes de activarlo.

## 1. Cuenta de Stripe en modo prueba

1. Crea la cuenta en [dashboard.stripe.com](https://dashboard.stripe.com/register). El modo prueba (_test mode_) no cobra nada.
2. **Connect → Empezar** (_platform setup_): elige **marketplace**: la plataforma cobra al comprador y paga a los vendedores. Stripe te pedirá aceptar que Glivik asume las comisiones de Stripe y los saldos negativos de los creadores; es la configuración que usa el código ([VEN-01](../producto/especificacion-lanzamiento-v2.md)). Sin este paso, el alta de cobros de los creadores falla.
3. En **Connect → Ajustes**, pon el nombre «Glivik» y tu marca para la pantalla de alta de los creadores.

Las cuentas de los creadores se crean con **Accounts v2** (la API actual de Stripe): solo reciben transferencias (_recipient_), entran a su panel **Express** con un enlace nuevo cada vez y su estado («puede cobrar») sale de la capacidad `stripe_transfers`.

## 2. Claves y webhooks

1. **Desarrolladores → Claves de API**: crea una **clave restringida** (`rk_test_…`) con permiso de escritura en Checkout Sessions, Accounts (v1 y v2), Account Links, Refunds, Transfers y Events, y de lectura en el resto que use la web. **Transfers** hace falta para el reembolso: la web devuelve el dinero y recupera la parte del creador (revierte la transferencia); sin ese permiso, el reembolso se queda a medias. Es más segura que la clave secreta (`sk_test_…`), que también funciona. Si una clave aparece en un chat, un correo o un commit, **cámbiala** (_Roll key_).
2. **Desarrolladores → Webhooks → Añadir endpoint**, dos veces, con la misma URL `https://<tu-web-de-dev>/api/webhooks/stripe`:
   - **Eventos de tu cuenta:** `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`. Copia su secreto de firma (`whsec_…`).
   - **Eventos de cuentas conectadas (Connect):** `account.updated`, `payout.failed`. Copia su secreto de firma.
3. **Desarrolladores → Webhooks → Añadir destino**, de tipo **eventos v2** (_thin events_), con la URL `https://<tu-web-de-dev>/api/webhooks/stripe-v2` y los eventos de **cuentas conectadas**: `v2.core.account[configuration.recipient].capability_status_updated`, `v2.core.account[requirements].updated` y `v2.core.account.updated`. Copia su secreto. Avisan cuando un creador termina el alta o Stripe le pide más datos.
4. Las webs de prueba de Vercel tienen protección de acceso. Para que Stripe pueda llamarlas, añade a la URL del webhook `?x-vercel-protection-bypass=<secreto>`, con el secreto de **Vercel → Settings → Deployment Protection → Protection Bypass for Automation**.

## 3. Variables en Vercel

Vercel → proyecto → **Settings → Environment Variables**, solo en **Preview** y **Development** mientras pruebas:

| Nombre                          | Valor                                                  |
| ------------------------------- | ------------------------------------------------------ |
| `STRIPE_SECRET_KEY`             | La clave restringida `rk_test_…` (o `sk_test_…`)       |
| `STRIPE_WEBHOOK_SECRET`         | El `whsec_…` de los eventos de tu cuenta               |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | El `whsec_…` de los eventos de Connect                 |
| `STRIPE_V2_WEBHOOK_SECRET`      | El `whsec_…` del destino de eventos v2                 |
| `SUPABASE_SECRET_KEY`           | Supabase → Project Settings → API Keys → `sb_secret_…` |
| `STRIPE_AUTOMATIC_TAX`          | Déjalo vacío hasta activar Stripe Tax (paso 5)         |
| `STRIPE_INVOICE_CREATION`       | Déjalo vacío hasta decidir quién factura (paso 5)      |
| `CHECKOUT_ENABLED`              | `1` para abrir las compras (ver nota)                  |

> **Nota.** Con las claves puestas pero sin `CHECKOUT_ENABLED=1`, los webhooks y los reembolsos funcionan, pero no se pueden iniciar compras nuevas. En **Preview** puedes ponerlo a `1` para probar. En **Production** solo se activa cuando el abogado y el asesor fiscal den el visto bueno (V2.0: POR-06, PAY-06, GATE-06; [ADR 0008](../decisiones/0008-especificacion-v2.md)).
>
> Con claves **reales** (`sk_live_…` o `rk_live_…`), la compra sigue cerrada hasta que `STRIPE_AUTOMATIC_TAX=1`: la ficha dice «IVA incluido» y, sin calcularlo, lo pagaría Glivik.

Vuelve a desplegar `dev` para que se apliquen.

## 4. Probar el circuito completo

1. Con una cuenta de creador, entra en **Panel → Cobros → Dar de alta mis cobros**. En modo prueba, Stripe acepta datos ficticios (usa sus botones de «datos de prueba»).
2. Al volver, la página muestra los pasos completados. Publica un artefacto de pago.
3. Con otra cuenta, cómpralo: marca la casilla de desistimiento y paga con la tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
4. Debes llegar a «¡Gracias por tu compra!» y ver «Ya es tuyo» en el artefacto. El creador ve la venta en **Panel → Ventas**.
5. Reembolso: en Stripe, abre el pago → **Reembolsar**, marcando «Revertir la transferencia» y «Reembolsar la comisión». El comprador pierde el acceso y la venta se descuenta.

En local, el mismo circuito funciona con la [Stripe CLI](https://docs.stripe.com/stripe-cli): `stripe listen --forward-to localhost:3000/api/webhooks/stripe` (te da un `whsec_…` temporal para `STRIPE_WEBHOOK_SECRET`).

### Prueba automática (C2)

`e2e/compra-stripe.spec.ts` repite este circuito sola, contra Stripe en modo prueba: crea un creador con una cuenta conectada de prueba, compra con la tarjeta `4242` en la página real de Stripe, comprueba el aviso, la licencia y la comisión del 20 %, y reembolsa desde **/admin → Pedidos** (el acceso se pierde y la transferencia al creador se revierte).

- En la CI corre si el repositorio tiene el secreto `E2E_STRIPE_SECRET_KEY` (**Settings → Secrets and variables → Actions**): una clave de **prueba** `rk_test_…` con los permisos de arriba. Sin el secreto, el paso se salta. Opcional: la variable `E2E_STRIPE_DESTINATION` con una cuenta conectada de prueba ya activa (`acct_…`); si falta, la prueba crea una y la reutiliza.
- Los avisos de Stripe de estos pagos se leen de la API y se firman en la propia prueba; no hace falta la Stripe CLI.
- Los pagos de la prueba llevan la marca `scope=e2e` y la web se arranca con `STRIPE_EVENT_SCOPE=e2e`. Como la cuenta de prueba de Stripe es compartida, el webhook de **dev** (sin esa variable) ignora esos pagos, y la prueba ignora los de dev. No pongas `STRIPE_EVENT_SCOPE` en Vercel.

Todas las sesiones de pago llevan la etiqueta `arca-checkout-ficha-…` (`integration_identifier`), para filtrarlas en el panel de Stripe.

## Marca de Glivik en Stripe

**Lo que pone el código en cada pago** (`checkoutBranding` y `CHECKOUT_COPY` en `src/lib/stripe/checkout.ts`), sin tocar el panel:

- **Página de pago:** logo claro de la cabecera de la web (`public/brand/logo-horizontal-light-1024.png`: piezas lagoon y letras ink), icono de app (`icon-512.png`), nombre «Glivik», fondo `#fafaf7`, botón `#0b0b0f`, letra Inter y esquinas redondeadas.
- **Producto:** nombre, frase corta y portada (si tiene y es pública).
- **Junto al botón «Pagar»:** «Pagas a Glivik. Tendrás el acceso en tu biblioteca nada más pagar.» (en inglés si la web está en inglés).
- **Factura en PDF** (cuando se active `STRIPE_INVOICE_CREATION`): pie «Glivik · Artefactos de IA, listos para usar.».
- **Vuelta a la web:** a la dirección estable (en producción, la web; en las versiones de prueba, la de la rama), con la sesión iniciada.

Stripe descarga las imágenes de una dirección pública. En producción es `https://glivik.com/brand/…`. Las versiones de prueba están protegidas y Stripe no puede leerlas, así que usan la copia del repositorio público en la rama `dev` (`BRAND_ASSETS_FALLBACK_URL` en `src/config/site.ts`). Si una imagen no se puede descargar, Stripe la omite y el pago sigue funcionando.

**Lo que solo se cambia a mano en el panel de Stripe** (la API no deja cambiar la cuenta de la plataforma). Hazlo **en modo prueba y otra vez en modo real**:

1. **Configuración → Marca** (_Branding_): icono `public/brand/icon-512.png`, logo `public/brand/logo-horizontal-light-1024.png`, color de marca `#0b0b0f` y color de acento `#0e5e5a` (lagoon). Es lo que usan los **recibos por correo** de Stripe, el **portal de facturas** y la **página de alta de los creadores** (Connect). Hoy está vacío.
2. **Configuración → Datos de la empresa → Datos públicos**: nombre público `Glivik`, web `https://glivik.com` y correo de soporte. Sale en los recibos y en el extracto. Hoy pone «Entorno de prueba de Arca» y `www.arca.com`, que no es nuestra.
3. **Descriptor del extracto bancario** (lo que ve el comprador en su banco): `GLIVIK.COM`. Hoy pone `WWW.ARCA.COM`.
4. **Configuración → Connect → Marca** (si aparece aparte): mismo icono, color y nombre, para el alta y el panel Express de los creadores.

## 5. Impuestos (Stripe Tax) y facturas

Depende de la decisión **D03** (quién es el vendedor ante Hacienda, art. 9 bis del IVA) y de tu asesor fiscal ([PAY-06](../producto/especificacion-lanzamiento-v2.md)). Por eso los dos interruptores están apagados.

**IVA.** En **Stripe → Tax → Ajustes**, pon la **dirección fiscal** de la empresa. Después añade un **registro** en cada sitio donde tu asesor confirme que Glivik debe cobrar IVA (por ejemplo, España y la ventanilla única europea, OSS). Solo entonces pon `STRIPE_AUTOMATIC_TAX=1`.

> **Cuidado.** Sin dirección fiscal ni registros, Stripe Tax **cobra 0 € de IVA sin avisar**. Antes de encenderlo en producción, haz una compra de prueba con una dirección española y comprueba en Stripe que el pago lleva IVA. A 9/12/2026 la cuenta de prueba no tiene ni dirección fiscal ni registros.

**Facturas.** Con `STRIPE_INVOICE_CREATION=1`, cada compra genera una factura en PDF que Stripe envía al comprador y que queda en el panel. Numeración, datos del emisor y textos legales se configuran en **Stripe → Ajustes → Facturas**, según lo que decida el asesor.

## 6. Producción

Solo tras la orden «publica en producción»: repite los pasos 2 a 5 en **modo live** (claves `sk_live_…`), con la URL de producción y las variables en **Production**. Cada destino de Stripe tiene su propia clave de firma: en Vercel, crea las tres `…_WEBHOOK_SECRET` solo para **Production**, sin reutilizar las de pruebas ni marcar varios entornos a la vez. Stripe revisará la cuenta de la plataforma antes de permitir cobros reales.
