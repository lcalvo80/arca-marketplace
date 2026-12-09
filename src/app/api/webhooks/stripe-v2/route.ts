import { readStripeConfig } from "@/lib/stripe/config";
import { getStripe } from "@/lib/stripe/client";
import { syncStripeAccount } from "@/lib/stripe/connect";
import { handleV2Notification } from "@/lib/stripe/events-v2";
import { reportError } from "@/lib/observability/report";
import { clientIp, rateLimit, RATE_LIMITS } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Destino de eventos v2 de Stripe: avisos de las cuentas de cobro de los
 * creadores creadas con Accounts v2 (VEN-01). Comprueba la firma y vuelve a
 * leer la cuenta. Sin el secreto `STRIPE_V2_WEBHOOK_SECRET` responde 503.
 */
export async function POST(request: Request) {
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
  if (!config?.v2WebhookSecret || !stripe || !db) {
    return Response.json({ error: "Pagos no configurados" }, { status: 503 });
  }

  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ error: "Firma no válida" }, { status: 400 });
  }
  let notification;
  try {
    notification = stripe.parseEventNotification(
      payload,
      signature,
      config.v2WebhookSecret,
    );
  } catch {
    return Response.json({ error: "Firma no válida" }, { status: 400 });
  }

  try {
    const outcome = await handleV2Notification(notification, (accountId) =>
      syncStripeAccount(db, stripe, accountId),
    );
    return Response.json(outcome);
  } catch (error) {
    await reportError(error, "webhook-stripe", {
      event_id: notification.id,
      event_type: notification.type,
    });
    return Response.json({ error: "No se pudo procesar" }, { status: 500 });
  }
}
