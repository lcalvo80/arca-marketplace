import { after } from "next/server";
import { readStripeConfig } from "@/lib/stripe/config";
import { getStripe } from "@/lib/stripe/client";
import { handleStripeEvent, verifyStripeEvent } from "@/lib/stripe/webhook";
import { webhookDeps } from "@/lib/stripe/webhook-deps";
import { reportError } from "@/lib/observability/report";
import { clientIp, rateLimit, RATE_LIMITS } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Webhook de Stripe. Comprueba la firma, ignora eventos ya procesados y
 * actualiza pedidos, accesos y cuentas de cobro. Con los pagos apagados
 * responde 503 sin hacer nada.
 */
export async function POST(request: Request) {
  // Stripe reintenta si recibe 429; el límite solo frena abusos de una IP.
  const limited = await rateLimit(
    RATE_LIMITS.webhook,
    clientIp(request.headers),
  );
  if (!limited.ok) {
    return Response.json(
      { error: "Demasiadas peticiones" },
      {
        status: 429,
        headers: { "Retry-After": String(limited.retryAfterSeconds) },
      },
    );
  }
  const config = readStripeConfig();
  const stripe = getStripe();
  const db = createAdminClient();
  if (!config || !stripe || !db) {
    return Response.json({ error: "Pagos no configurados" }, { status: 503 });
  }

  const payload = await request.text();
  const event = verifyStripeEvent(
    stripe,
    payload,
    request.headers.get("stripe-signature"),
    config.webhookSecrets,
  );
  if (!event) {
    return Response.json({ error: "Firma no válida" }, { status: 400 });
  }

  try {
    const deps = webhookDeps(db, stripe);
    const outcome = await handleStripeEvent(
      event,
      {
        ...deps,
        // Los correos salen después de responder: el pago ya está confirmado y
        // Stripe no espera por ellos.
        async purchaseConfirmed(orderId, email) {
          after(async () => {
            try {
              await deps.purchaseConfirmed(orderId, email);
            } catch (error) {
              console.error(
                "Correo de compra",
                orderId,
                error instanceof Error ? error.message : error,
              );
            }
          });
        },
      },
      config.eventScope,
    );
    return Response.json(outcome);
  } catch (error) {
    // Sin datos personales: solo el evento y el motivo. En Sentry, el área
    // «webhook-stripe» dispara la alerta de webhooks fallidos.
    await reportError(error, "webhook-stripe", {
      event_id: event.id,
      event_type: event.type,
    });
    return Response.json({ error: "No se pudo procesar" }, { status: 500 });
  }
}
