# Activar Sentry, PostHog y Vercel Analytics

Las tres herramientas son opcionales. Sin claves la web funciona igual: no se descarga su código y la política de seguridad (CSP) no les abre la puerta. Ambas tienen plan gratuito suficiente para empezar.

## Sentry (errores)

1. Crea una cuenta en sentry.io **en la región UE** (se elige al registrarse) y un proyecto de tipo «Next.js».
2. Copia el **DSN** (Settings → Client Keys). Tiene la forma `https://…@o….ingest.de.sentry.io/123`.
3. En Vercel → proyecto → Settings → Environment Variables, añade `NEXT_PUBLIC_SENTRY_DSN` en Production (y en Preview si quieres ver errores de pruebas).
4. Vuelve a desplegar. Para comprobarlo, provoca un error en una vista previa y mira que aparece en Sentry.
5. Para ver los errores con su archivo y línea reales (no el código comprimido), crea en Sentry un **Organization Token** (Settings → Developer Settings → Organization Tokens) y guárdalo en Vercel como `SENTRY_AUTH_TOKEN`, de tipo **Sensitive**, en Production y en Preview de `dev`. Al construir, `next.config.ts` sube los mapas del código a Sentry y los borra de la web; sin el token, la construcción sigue igual y no sube nada.

Qué se envía: el error, la página y la versión desplegada. **No** se envían IP, cookies, cabeceras, formularios ni parámetros de la URL (ver `SENTRY_DATA_COLLECTION` en `src/lib/observability/config.ts`). No se miden tiempos (`tracesSampleRate: 0`), para no gastar cuota.

### Alertas (R4)

Cada error que la aplicación captura lleva la etiqueta `area`. Crea estas tres reglas en Sentry → **Alerts → Create Alert → Issues**. En «Then perform these actions», elige **Send a notification to** tu correo (o al equipo).

**1. Dinero (aviso al momento).** Cuando: «A new issue is created» **o** «The issue changes state from resolved to unresolved». Filtro: «The event's tags match» `area` **is in** (si tu Sentry no admite listas, añade un filtro «equals» por área y elige «if **any** of these filters match»):

| Área                      | Qué ha pasado                                                            | Qué hacer                                                                                                               |
| ------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `webhook-stripe`          | Un evento de Stripe no se ha podido procesar.                            | [Webhook caído](webhook-caido.md)                                                                                       |
| `stripe-checkout`         | No se ha podido abrir el pago de un pedido.                              | Mira el error; la persona puede volver a intentarlo. Si se repite, revisa las claves.                                   |
| `stripe-checkout-attach`  | El pago se abrió, pero no se pudo enlazar con el pedido.                 | El webhook lo concilia; si no, [webhook caído](webhook-caido.md).                                                       |
| `stripe-refund`           | Una devolución no se ha podido enviar a Stripe.                          | [Reembolso manual](reembolso-manual.md)                                                                                 |
| `package-integrity`       | Un archivo guardado no coincide con la versión aprobada y no se entrega. | Suspende el producto en Admin y compara el archivo con la huella de su versión antes de volver a publicarlo.            |
| `stripe-dispute-evidence` | No se pudieron preparar las pruebas de una disputa.                      | [Disputas](disputas.md): revisa el borrador y envíalo desde Admin → Disputas.                                           |
| `reconciliation`          | La conciliación diaria con Stripe encontró diferencias o falló.          | [Conciliación](conciliacion.md): revisa las incidencias en Admin → Contabilidad.                                        |
| `package-scan`            | Un paquete subido no se ha podido analizar. Se reintenta solo.           | Si se repite: Vercel → Sandboxes (cupo del mes) y tarea `subidas`. No es de dinero: puedes dejarlo fuera de esta regla. |
| `alert-test`              | Prueba desde Admin → Ajustes → «Enviar un error de prueba».              | Nada: confirma que la alerta llega.                                                                                     |

Frecuencia de acción: **5 minutos** (para no recibir el mismo aviso en bucle).

**2. Errores nuevos (resumen).** Cuando: «A new issue is created». Sin filtro. Acción: correo. Sirve para enterarse de fallos que no son de dinero.

**3. Picos.** Cuando: «The issue is seen more than **10** times in **1 hour**». Sin filtro. Acción: correo.

### Comprobar que las alertas llegan

1. Entra como admin en **Admin → Ajustes → Alertas de errores** y pulsa «Enviar un error de prueba». Si dice que Sentry no está activo, falta el DSN (paso 3).
2. En Sentry → Issues aparece «Prueba de alerta de Glivik (fecha)» con la etiqueta `area: alert-test`.
3. En unos minutos te llega el correo de la regla «Dinero». Si no llega, revisa el filtro de la regla y tus ajustes de notificaciones en Sentry (User Settings → Notifications).
4. Marca la incidencia de prueba como **Resolved**. La próxima prueba vuelve a avisar porque pasa de resuelta a no resuelta.

Repite la prueba después de cambiar las reglas y antes del lanzamiento (checklist 7).

## PostHog (estadísticas)

1. Crea una cuenta en posthog.com **en la región EU Cloud**.
2. Copia la clave del proyecto (`phc_…`) en Project settings.
3. En Vercel añade `NEXT_PUBLIC_POSTHOG_KEY` y, si no es la UE por defecto, `NEXT_PUBLIC_POSTHOG_HOST` (`https://eu.i.posthog.com` o `https://us.i.posthog.com`).
4. Vuelve a desplegar.

PostHog solo se carga si la persona acepta las cookies de medición. Mide páginas vistas y dos acciones (`share_clicked`, `waitlist_joined`); no hay grabación de sesiones, encuestas ni captura automática de clics. La política de cookies ya lo explica.

PostHog trae activadas por defecto en su panel otras capturas (clics sin efecto, mapas de calor, velocidad de carga, errores). El código las apaga (`src/components/analytics.tsx`), así que no hace falta tocar esos ajustes. Ojo al probar: PostHog descarta las visitas de navegadores automáticos (Playwright, robots); para ver datos, entra con tu navegador normal y acepta las cookies.

El servidor envía además recuentos anónimos (`creator_onboarded`, `artifact_published`, `checkout_started`, `purchase_completed`) con el identificador fijo `arca-servidor`: datos del artefacto o del pedido, nunca de la persona. Con ellos se monta el embudo del Anexo B.7 (red → lista de espera → compra) en un panel de PostHog. La lista de eventos está en `src/lib/observability/events.ts`.

## Vercel Analytics y Speed Insights (visitas y velocidad, C8)

Miden las visitas por página y la velocidad real de la web (Core Web Vitals) con los navegadores de quien la usa. Los dos tienen un plan gratuito en Vercel Hobby. El código ya está y queda **apagado** hasta que hagas esto:

1. En Vercel → proyecto `arca-marketplace` → **Analytics**, pulsa **Enable**.
2. En la misma página, pestaña **Speed Insights**, pulsa **Enable**.
3. En **Settings → Environment Variables** añade `NEXT_PUBLIC_VERCEL_INSIGHTS` = `1` en el entorno que quieras (Preview para `dev`, Production al publicar).
4. Vuelve a desplegar.

No pongas la variable sin los pasos 1 y 2: el script no existiría y cada página daría un error en la consola del navegador (empeora Lighthouse).

Igual que PostHog, solo se cargan si la persona acepta las cookies de medición. No instalan cookies, y a Vercel le llega la dirección de la página sin parámetros (`src/components/vercel-insights.tsx`). La política de privacidad y la de cookies ya lo explican. El abogado confirma si esta medición necesita consentimiento (R6); si dice que no, basta con quitar esa condición del componente.

## Apagar

Borra la variable en Vercel y vuelve a desplegar.
