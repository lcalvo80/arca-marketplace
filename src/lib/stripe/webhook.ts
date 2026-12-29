import type Stripe from "stripe";

/*
 * Lógica del webhook de Stripe, separada de Next y de las claves para poder
 * probarla con eventos simulados. Cada efecto pasa por `deps`.
 *
 * Idempotencia: el evento se registra como procesado solo al terminar bien. Si
 * algo falla, se responde con error y Stripe lo reintenta; todas las
 * operaciones toleran repetirse (la base de datos ignora lo ya hecho y el
 * ajuste de la transferencia mira cuánto se ha recuperado ya).
 */

export type WebhookDeps = {
  alreadyProcessed(eventId: string): Promise<boolean>;
  markProcessed(eventId: string, type: string): Promise<void>;
  checkoutCompleted(input: {
    orderId: string;
    sessionId: string;
    paymentIntentId: string;
    amountTotal: number | null;
    taxCents: number;
  }): Promise<{ newlyPaid: boolean; transferReversalCents: number }>;
  /** Avisa al comprador («Gracias por tu compra»). Un fallo aquí no frena el webhook. */
  /** Pago confirmado por primera vez: correos al comprador (si hay correo) y al creador. */
  purchaseConfirmed(orderId: string, email: string | null): Promise<void>;
  checkoutExpired(orderId: string): Promise<void>;
  /** Pago diferido iniciado (p. ej., adeudo SEPA): aún sin dinero ni acceso (ORD-04). */
  checkoutProcessing(orderId: string, sessionId: string): Promise<void>;
  /** El pago diferido falló (ORD-04). */
  checkoutFailed(orderId: string): Promise<void>;
  /** Devolución confirmada; `refundedCents` es el total devuelto hasta ahora (SUP-05). */
  chargeRefunded(
    paymentIntentId: string,
    fully: boolean,
    refundedCents: number,
  ): Promise<void>;
  /** Contracargo abierto: Stripe retiene el importe (PAY-03, FIN-01). */
  disputeOpened(
    paymentIntentId: string,
    disputeId: string,
    amountCents: number,
    /** Fecha límite para enviar pruebas (ISO), si Stripe la da. */
    dueBy: string | null,
  ): Promise<void>;
  /** Contracargo cerrado: ganado (vuelve el dinero) o perdido. */
  disputeClosed(
    paymentIntentId: string,
    disputeId: string,
    won: boolean,
  ): Promise<void>;
  accountUpdated(
    accountId: string,
    charges: boolean,
    payouts: boolean,
  ): Promise<void>;
  payoutFailed(
    accountId: string,
    payoutId: string,
    reason: string,
  ): Promise<void>;
  /**
   * Disputa perdida: recupera la parte del creador de su transferencia. Si su
   * cuenta de Stripe se queda en negativo, Stripe lo compensa con sus
   * siguientes ventas (C25, sin reservas).
   */
  disputeLost(paymentIntentId: string, disputeId: string): Promise<void>;
  /** Recupera `amountCents` de la transferencia al creador de ese pago (sin pasarse de lo ya recuperado). */
  reverseTransfer(
    paymentIntentId: string,
    amountCents: number,
    orderId: string,
  ): Promise<void>;
};

export type WebhookOutcome =
  | { status: "processed"; type: string }
  | { status: "duplicate" }
  | { status: "ignored"; type: string };

function idOf(
  value: string | { id: string } | null | undefined,
): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

export async function completeSession(
  session: Stripe.Checkout.Session,
  deps: WebhookDeps,
) {
  const orderId = session.metadata?.order_id ?? session.client_reference_id;
  const paymentIntentId = idOf(session.payment_intent);
  if (!orderId || !paymentIntentId) {
    throw new Error("Sesión de pago sin pedido o sin pago asociado");
  }
  const { newlyPaid, transferReversalCents } = await deps.checkoutCompleted({
    orderId,
    sessionId: session.id,
    paymentIntentId,
    amountTotal: session.amount_total,
    taxCents: session.total_details?.amount_tax ?? 0,
  });
  if (transferReversalCents > 0) {
    await deps.reverseTransfer(paymentIntentId, transferReversalCents, orderId);
  }
  const email = session.customer_details?.email ?? session.customer_email;
  if (newlyPaid) {
    try {
      await deps.purchaseConfirmed(orderId, email ?? null);
    } catch (error) {
      // El correo es un extra: el pago y el acceso ya están confirmados.
      console.error(
        "Correo de compra",
        orderId,
        error instanceof Error ? error.message : error,
      );
    }
  }
}

/**
 * Ámbito con el que se marcó el pago (metadatos `scope` de la sesión y del
 * cargo). Solo cuenta en los eventos de pagos y reembolsos; el resto (cuentas
 * de creadores, disputas) no lleva marca.
 */
function eventScopeOf(event: Stripe.Event): string | null | undefined {
  if (
    !event.type.startsWith("checkout.session.") &&
    event.type !== "charge.refunded"
  )
    return undefined;
  const object = event.data.object as {
    metadata?: Record<string, string> | null;
  };
  return object.metadata?.scope ?? null;
}

export async function handleStripeEvent(
  event: Stripe.Event,
  deps: WebhookDeps,
  scope: string | null = null,
): Promise<WebhookOutcome> {
  // Pago de otro entorno que comparte la cuenta de Stripe en modo prueba (por
  // ejemplo, las pruebas automáticas): no es de esta web, se ignora sin error.
  const eventScope = eventScopeOf(event);
  if (eventScope !== undefined && eventScope !== scope) {
    return { status: "ignored", type: event.type };
  }
  if (await deps.alreadyProcessed(event.id)) return { status: "duplicate" };

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      // Con métodos de pago diferidos, el dinero llega después: el pedido queda
      // «en proceso» hasta async_payment_succeeded o async_payment_failed.
      if (session.payment_status === "unpaid") {
        const orderId =
          session.metadata?.order_id ?? session.client_reference_id;
        if (!orderId) return { status: "ignored", type: event.type };
        await deps.checkoutProcessing(orderId, session.id);
        break;
      }
      await completeSession(session, deps);
      break;
    }
    case "checkout.session.expired": {
      const session = event.data.object;
      const orderId = session.metadata?.order_id ?? session.client_reference_id;
      if (orderId) await deps.checkoutExpired(orderId);
      break;
    }
    case "checkout.session.async_payment_failed": {
      const session = event.data.object;
      const orderId = session.metadata?.order_id ?? session.client_reference_id;
      if (orderId) await deps.checkoutFailed(orderId);
      break;
    }
    case "charge.refunded": {
      const charge = event.data.object;
      const paymentIntentId = idOf(charge.payment_intent);
      if (!paymentIntentId) return { status: "ignored", type: event.type };
      await deps.chargeRefunded(
        paymentIntentId,
        charge.refunded,
        charge.amount_refunded,
      );
      break;
    }
    case "charge.dispute.created": {
      const dispute = event.data.object;
      const paymentIntentId = idOf(dispute.payment_intent);
      if (!paymentIntentId) return { status: "ignored", type: event.type };
      const dueBy = dispute.evidence_details?.due_by;
      await deps.disputeOpened(
        paymentIntentId,
        dispute.id,
        dispute.amount,
        dueBy ? new Date(dueBy * 1000).toISOString() : null,
      );
      break;
    }
    case "charge.dispute.closed": {
      const dispute = event.data.object;
      const paymentIntentId = idOf(dispute.payment_intent);
      if (!paymentIntentId) return { status: "ignored", type: event.type };
      // «warning_closed»: era solo una consulta y el dinero no se retiró.
      const won =
        dispute.status === "won" || dispute.status === "warning_closed";
      await deps.disputeClosed(paymentIntentId, dispute.id, won);
      if (!won) await deps.disputeLost(paymentIntentId, dispute.id);
      break;
    }
    case "account.updated": {
      const account = event.data.object;
      await deps.accountUpdated(
        account.id,
        account.charges_enabled === true,
        account.payouts_enabled === true,
      );
      break;
    }
    case "payout.failed": {
      const payout = event.data.object;
      if (!event.account) return { status: "ignored", type: event.type };
      await deps.payoutFailed(
        event.account,
        payout.id,
        payout.failure_code ?? payout.failure_message ?? "desconocido",
      );
      break;
    }
    default:
      return { status: "ignored", type: event.type };
  }

  await deps.markProcessed(event.id, event.type);
  return { status: "processed", type: event.type };
}

/** Verifica la firma con cada secreto configurado (cuenta y Connect). */
export function verifyStripeEvent(
  stripe: Pick<Stripe, "webhooks">,
  payload: string,
  signature: string | null,
  secrets: readonly string[],
): Stripe.Event | null {
  if (!signature) return null;
  for (const secret of secrets) {
    try {
      return stripe.webhooks.constructEvent(payload, signature, secret);
    } catch {
      // Se prueba con el siguiente secreto.
    }
  }
  return null;
}
