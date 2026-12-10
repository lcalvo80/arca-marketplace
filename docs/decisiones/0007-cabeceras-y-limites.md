# ADR 0007 — Cabeceras de seguridad y límite de peticiones

- **Estado:** Aceptada
- **Fecha:** 2026-12-07
- **Decidido por:** agente, dentro del encargo de la Fase 8

## Cabeceras

Todas las respuestas, salvo `/preview` (que lleva su propia CSP con `sandbox`, ver [ADR 0004](0004-vista-previa-aislada.md)), llevan las cabeceras de `src/lib/security/headers.ts`:

| Cabecera                                                                      | Valor y motivo                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Content-Security-Policy`                                                     | Solo código de la propia web. Imágenes de Supabase Storage, subidas a Supabase, formularios hacia Stripe Checkout/Connect y Supabase, `iframe` solo de la propia web, nadie puede incrustar Glivik (`frame-ancestors 'none'`). |
| `Strict-Transport-Security`                                                   | Dos años, con subdominios y `preload`: siempre HTTPS.                                                                                                                                                                          |
| `X-Frame-Options: DENY`                                                       | Lo mismo que `frame-ancestors`, para navegadores antiguos.                                                                                                                                                                     |
| `Referrer-Policy: strict-origin-when-cross-origin`                            | A otras webs solo se envía el dominio, nunca la ruta.                                                                                                                                                                          |
| `Permissions-Policy`                                                          | Sin cámara, micrófono, ubicación, pagos del navegador ni USB.                                                                                                                                                                  |
| `X-Content-Type-Options: nosniff` y `Cross-Origin-Opener-Policy: same-origin` | Endurecimiento estándar.                                                                                                                                                                                                       |

**Sin nonces.** Una CSP con nonce obliga a que todas las páginas se generen en cada visita (Next.js no puede servirlas estáticas ni con prerender parcial), lo que hace la web más lenta y más cara. A cambio, `script-src` lleva `'unsafe-inline'`, como recomienda la guía de Next.js para webs estáticas. El riesgo se contiene porque el HTML de los creadores nunca se pinta en la web principal (solo en `/preview`, aislado) y el Markdown se limpia.

La URL de Supabase se lee **al compilar** (`NEXT_PUBLIC_SUPABASE_URL`). Si cambia el proyecto, hay que volver a desplegar.

## Límite de peticiones

`src/lib/security/rate-limit.ts`, con ventanas fijas:

| Qué                      | Límite                                                         | Por                                 |
| ------------------------ | -------------------------------------------------------------- | ----------------------------------- |
| Pedir enlace de acceso   | 10 / 10 min y 5 / 10 min por email                             | IP y email                          |
| Entrar con Google/GitHub | 10 / 10 min                                                    | IP                                  |
| Subir archivos (panel)   | 60 / hora                                                      | usuario                             |
| Descargar                | 30 / 10 min (además del límite de 20/hora de la base de datos) | usuario                             |
| Abrir el pago            | 10 / 10 min                                                    | usuario                             |
| Webhook de Stripe        | 300 / min                                                      | IP (Stripe reintenta si recibe 429) |
| Lista de espera          | 5 / hora                                                       | IP                                  |
| Valoraciones             | 20 / hora                                                      | usuario                             |

- **Con Upstash Redis** (`UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`) el contador es común a todas las instancias. El plan gratuito basta. Se llama a su API REST con `fetch`, sin dependencias nuevas.
- **Sin Upstash** se cuenta en la memoria de cada instancia de Vercel: frena abusos sencillos, pero no es exacto. Para producción conviene configurarlo.
- Si Upstash no responde, **se deja pasar** y se registra en el log: un fallo del limitador no debe impedir entrar o pagar.
- Supabase Auth tiene además sus propios límites de envío de correos.
