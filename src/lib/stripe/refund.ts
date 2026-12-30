import type Stripe from "stripe";

/** Lo mínimo de Stripe que usa un reembolso: así se prueba sin red. */
export type RefundClient = {
  refunds: Pick<Stripe["refunds"], "create" | "list">;
  paymentIntents: Pick<Stripe["paymentIntents"], "retrieve">;
  transfers: Pick<
    Stripe["transfers"],
    "retrieve" | "createReversal" | "listReversals"
  >;
};

/** Una devolución guardada en la base de datos antes de llamar a Stripe. */
export type RefundOperation = {
  /** Es la clave de idempotencia y va en los metadatos de Stripe. */
  id: string;
  orderId: string;
  paymentIntentId: string;
  amountCents: number;
  /**
   * Lo máximo que se recupera del creador: su parte proporcional en una
   * devolución parcial. null: todo lo que quede de la transferencia.
   */
  creatorShareCents: number | null;
  /** Ya devuelto al comprador: solo falta recuperar la parte del creador. */
  refundId: string | null;
};

/** Guarda cada paso. Si uno falla, el siguiente intento sigue desde ahí. */
export type RefundStore = {
  sent(operationId: string, refundId: string): Promise<void>;
  rejected(operationId: string): Promise<void>;
  done(operationId: string, recoveredCents: number): Promise<void>;
  failed(operationId: string): Promise<void>;
};

export type RefundOutcome =
  /** Devuelto y recuperada la parte del creador. */
  | { state: "done"; recoveredCents: number }
  /** Devuelto al comprador; falta recuperar la parte del creador. */
  | { state: "recovering"; error: unknown }
  /** Stripe la rechazó: no se ha movido dinero. */
  | { state: "rejected"; error: unknown }
  /** No se sabe si llegó a Stripe: se reintenta sin riesgo de pagar dos veces. */
  | { state: "unknown"; error: unknown }
  /** Comprobación sin envío: esa devolución no está en Stripe. */
  | { state: "not_sent" };

const REJECTED = new Set([
  "StripeInvalidRequestError",
  "StripeCardError",
  "StripeAuthenticationError",
  "StripePermissionError",
]);

/** ¿Es un «no» claro de Stripe, y no un corte de red o un error suyo? */
export function isRejection(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    REJECTED.has(String(error.type))
  );
}

/** ¿Está ya en Stripe? Las claves de idempotencia caducan; los metadatos no. */
async function findRefund(
  stripe: RefundClient,
  op: RefundOperation,
): Promise<Pick<Stripe.Refund, "id" | "status"> | null> {
  const { data } = await stripe.refunds.list({
    payment_intent: op.paymentIntentId,
    limit: 100,
  });
  return data.find((r) => r.metadata?.operation_id === op.id) ?? null;
}

/** Recupera del creador su parte. Repetirlo no la recupera dos veces. */
async function recoverShare(
  stripe: RefundClient,
  op: RefundOperation,
): Promise<number> {
  const intent = await stripe.paymentIntents.retrieve(op.paymentIntentId, {
    expand: ["latest_charge"],
  });
  const charge = intent.latest_charge;
  const transferId =
    charge && typeof charge !== "string"
      ? typeof charge.transfer === "string"
        ? charge.transfer
        : (charge.transfer?.id ?? null)
      : null;
  if (!transferId) return 0;

  const { data: reversals } = await stripe.transfers.listReversals(transferId, {
    limit: 100,
  });
  const already = reversals.find((r) => r.metadata?.operation_id === op.id);
  if (already) return already.amount;

  const transfer = await stripe.transfers.retrieve(transferId);
  const left = transfer.amount - transfer.amount_reversed;
  const pending =
    op.creatorShareCents === null ? left : Math.min(left, op.creatorShareCents);
  if (pending <= 0) return 0;
  await stripe.transfers.createReversal(
    transferId,
    {
      amount: pending,
      metadata: {
        order_id: op.orderId,
        operation_id: op.id,
        motivo: "reembolso",
      },
    },
    { idempotencyKey: `reembolso-transferencia-${op.id}` },
  );
  return pending;
}

/**
 * Reembolso de un pedido, total o parcial (SUP-05). Glivik devuelve el importe
 * al comprador y recupera del creador su parte. La comisión de Glivik no se le
 * cobra al creador: la asume la plataforma.
 *
 * Cada paso se guarda al terminar, así que se puede llamar otra vez con la misma
 * operación: sigue donde se quedó y nunca devuelve dos veces. El pedido pasa a
 * «Reembolsado» cuando Stripe avisa por el webhook.
 *
 * Con `send: false` solo comprueba y termina lo que ya está en Stripe: es lo que
 * hace la conciliación diaria, que no envía dinero por su cuenta.
 */
export async function runRefund(
  stripe: RefundClient,
  store: RefundStore,
  op: RefundOperation,
  options: { reason: string; send: boolean },
): Promise<RefundOutcome> {
  if (!op.refundId) {
    let refund: Pick<Stripe.Refund, "id" | "status"> | null;
    try {
      refund = await findRefund(stripe, op);
    } catch (error) {
      // Sin poder mirar en Stripe no se envía nada.
      await store.failed(op.id);
      return { state: "unknown", error };
    }
    if (!refund) {
      if (!options.send) return { state: "not_sent" };
      try {
        refund = await stripe.refunds.create(
          {
            payment_intent: op.paymentIntentId,
            amount: op.amountCents,
            reason: "requested_by_customer",
            metadata: {
              order_id: op.orderId,
              operation_id: op.id,
              motivo: options.reason.slice(0, 450),
            },
          },
          { idempotencyKey: `reembolso-${op.id}` },
        );
      } catch (error) {
        if (isRejection(error)) {
          await store.rejected(op.id);
          return { state: "rejected", error };
        }
        await store.failed(op.id);
        return { state: "unknown", error };
      }
    }
    if (refund.status === "failed" || refund.status === "canceled") {
      await store.rejected(op.id);
      return {
        state: "rejected",
        error: new Error(`Devolución ${refund.status} en Stripe`),
      };
    }
    try {
      await store.sent(op.id, refund.id);
    } catch (error) {
      // Ya devuelto: el próximo intento la encuentra por sus metadatos.
      return { state: "recovering", error };
    }
  }

  try {
    const recoveredCents = await recoverShare(stripe, op);
    await store.done(op.id, recoveredCents);
    return { state: "done", recoveredCents };
  } catch (error) {
    await store.failed(op.id);
    return { state: "recovering", error };
  }
}
