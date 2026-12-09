# Activar Sentry y PostHog

Las dos herramientas son opcionales. Sin claves la web funciona igual: no se descarga su código y la política de seguridad (CSP) no les abre la puerta. Ambas tienen plan gratuito suficiente para empezar.

## Sentry (errores)

1. Crea una cuenta en sentry.io **en la región UE** (se elige al registrarse) y un proyecto de tipo «Next.js».
2. Copia el **DSN** (Settings → Client Keys). Tiene la forma `https://…@o….ingest.de.sentry.io/123`.
3. En Vercel → proyecto → Settings → Environment Variables, añade `NEXT_PUBLIC_SENTRY_DSN` en Production (y en Preview si quieres ver errores de pruebas).
4. Vuelve a desplegar. Para comprobarlo, provoca un error en una vista previa y mira que aparece en Sentry.
5. Para ver los errores con su archivo y línea reales (no el código comprimido), crea en Sentry un **Organization Token** (Settings → Developer Settings → Organization Tokens) y guárdalo en Vercel como `SENTRY_AUTH_TOKEN`, de tipo **Sensitive**, en Production y en Preview de `dev`. Al construir, `next.config.ts` sube los mapas del código a Sentry y los borra de la web; sin el token, la construcción sigue igual y no sube nada.

Qué se envía: el error, la página y la versión desplegada. **No** se envían IP, cookies, cabeceras, formularios ni parámetros de la URL (ver `SENTRY_DATA_COLLECTION` en `src/lib/observability/config.ts`). No se miden tiempos (`tracesSampleRate: 0`), para no gastar cuota.

### Alertas recomendadas

En Sentry → Alerts → Create Alert → «Issues»:

- **Webhook de Stripe:** cuando aparezca un error con la etiqueta `area` = `webhook-stripe`, aviso por correo al momento. Qué hacer: [webhook caído](webhook-caido.md).
- **Pago:** etiqueta `area` = `stripe-checkout`, aviso por correo.
- **General:** un error nuevo (first seen), resumen diario.

## PostHog (estadísticas)

1. Crea una cuenta en posthog.com **en la región EU Cloud**.
2. Copia la clave del proyecto (`phc_…`) en Project settings.
3. En Vercel añade `NEXT_PUBLIC_POSTHOG_KEY` y, si no es la UE por defecto, `NEXT_PUBLIC_POSTHOG_HOST` (`https://eu.i.posthog.com` o `https://us.i.posthog.com`).
4. Vuelve a desplegar.

PostHog solo se carga si la persona acepta las cookies de medición. Mide páginas vistas y dos acciones (`share_clicked`, `waitlist_joined`); no hay grabación de sesiones, encuestas ni captura automática de clics. La política de cookies ya lo explica.

PostHog trae activadas por defecto en su panel otras capturas (clics sin efecto, mapas de calor, velocidad de carga, errores). El código las apaga (`src/components/analytics.tsx`), así que no hace falta tocar esos ajustes. Ojo al probar: PostHog descarta las visitas de navegadores automáticos (Playwright, robots); para ver datos, entra con tu navegador normal y acepta las cookies.

El servidor envía además recuentos anónimos (`creator_onboarded`, `artifact_published`, `checkout_started`, `purchase_completed`) con el identificador fijo `arca-servidor`: datos del artefacto o del pedido, nunca de la persona. Con ellos se monta el embudo del Anexo B.7 (red → lista de espera → compra) en un panel de PostHog. La lista de eventos está en `src/lib/observability/events.ts`.

## Apagar

Borra la variable en Vercel y vuelve a desplegar.
