# Runbook — Webhook de Stripe caído

Úsalo cuando un comprador ha pagado pero su pedido sigue «pendiente» y no tiene el artefacto en la biblioteca, o cuando Stripe avisa de entregas fallidas.

## 1. Confirmar

1. Stripe → _Developers → Webhooks_ → el endpoint `https://<dominio>/api/webhooks/stripe` (y el de Connect).
2. Mira las entregas recientes:
   - **400 «Firma no válida»:** el secreto `STRIPE_WEBHOOK_SECRET` (o el de Connect) en Vercel no coincide con el del endpoint.
   - **503 «Pagos no configurados»:** falta alguna clave de Stripe o `SUPABASE_SECRET_KEY` en ese entorno de Vercel.
   - **429:** demasiadas peticiones desde una IP (no debería pasar con Stripe; si pasa, sube el límite `webhook` en `src/lib/security/rate-limit.ts`).
   - **500 «No se pudo procesar»:** error al escribir en la base de datos. Busca el `event.id` en los logs de Vercel.
   - **Sin respuesta / timeout:** la web está caída; ver [rollback](rollback.md).

## 2. Arreglar la causa

- Secreto erróneo: copia el _Signing secret_ del endpoint en Stripe a la variable de Vercel del entorno y **vuelve a desplegar** (las variables se leen al arrancar).
- Error de base de datos: revisa el mensaje en los logs; si viene de una migración reciente, sigue el [rollback](rollback.md).

## 3. Reenviar los eventos

Stripe reintenta solo durante 3 días. Para no esperar:

1. Stripe → _Webhooks_ → endpoint → evento fallido → **Resend** (Reenviar).
2. O con la CLI: `stripe events resend <evt_…>`.

Reenviar es seguro: Glivik guarda cada evento procesado en `stripe_events` y **ignora los repetidos**.

## 4. Comprobar

- El pedido pasa a «Pagado» en `/pedidos/<id>` y el artefacto aparece en `/library` del comprador.
- `/admin/auditoria` muestra el evento del pedido.

## 5. Si han pasado más de 3 días

Los eventos ya no se pueden reenviar. Busca el pago en Stripe (_Payments_), anota el `payment_intent` y el `order_id` de sus _metadata_, y pide a una persona técnica que ejecute en Supabase la función `stripe_checkout_completed` con esos datos, igual que haría el webhook. No edites tablas a mano.
