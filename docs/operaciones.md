# Guía de operaciones

Qué mirar y dónde, una vez la web esté en producción. Cada problema concreto tiene su runbook en [runbooks/](runbooks/).

## Comprobaciones rápidas

| Qué               | Cómo                             | Bien si…                                 |
| ----------------- | -------------------------------- | ---------------------------------------- |
| La web responde   | `GET /api/health`                | `status: ok` y el `commit` esperado      |
| Último despliegue | Vercel → _Deployments_           | `Ready` en producción                    |
| Errores           | Sentry (cuando esté activo)      | Sin errores nuevos tras un despliegue    |
| Pagos             | Stripe → _Developers → Webhooks_ | Sin entregas fallidas                    |
| Correos           | Resend → _Emails_                | Sin rebotes en masa                      |
| Base de datos     | Supabase → _Reports_             | Sin picos de CPU ni conexiones al límite |
| Moderación        | `/admin`                         | Cola de revisión y reportes al día       |

## Registro de lo que pasa

- **Auditoría:** `/admin/auditoria` muestra pedidos, reembolsos, moderación y cambios de rol (tabla `audit_log`).
- **Logs de Vercel:** _Project → Logs_. Las funciones no escriben datos personales en el log.
- **Webhooks:** la tabla `stripe_events` guarda cada evento procesado (así un reintento de Stripe no se aplica dos veces).

## Variables de entorno

Lista completa y para qué sirve cada una en [`.env.example`](../.env.example). Se configuran en Vercel por entorno. Lo que está apagado mientras falte su clave:

| Servicio         | Variables                                                                                            | Sin ellas                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Stripe           | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CONNECT_WEBHOOK_SECRET`, `SUPABASE_SECRET_KEY` | No se puede comprar (solo artefactos gratis)   |
| Resend           | `RESEND_API_KEY`, `EMAIL_FROM`                                                                       | No salen correos (la web funciona igual)       |
| Upstash          | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`                                                 | Límite de peticiones en memoria (menos exacto) |
| Sentry / PostHog | ver `.env.example`                                                                                   | Sin informe de errores ni analítica            |

## Runbooks

- [Rollback de un despliegue](runbooks/rollback.md)
- [Webhook de Stripe caído](runbooks/webhook-caido.md)
- [Reembolso manual](runbooks/reembolso-manual.md)
- [Incidente de seguridad](runbooks/incidente-seguridad.md)
- [Dominio glivik.com (DNS, correo y producción)](runbooks/dominio-glivik.md)
- [Copias de seguridad de Supabase](runbooks/copias-de-seguridad.md)
- [Equipo interno y verificación en dos pasos](runbooks/equipo-y-mfa.md)
- [Activar Stripe](runbooks/activar-stripe.md) · [Activar correos](runbooks/activar-correos.md) · [Activar Sentry y PostHog](runbooks/activar-observabilidad.md) · [Supabase](runbooks/supabase.md)
