import type Stripe from "stripe";

/** Lo mínimo de Stripe que usa un reembolso: así se prueba sin red. */
export type RefundClient = {
  refunds: Pick<Stripe["refunds"], "create">;
  paymentIntents: Pick<Stripe["paymentIntents"], "retrieve">;
  transfers: Pick<Stripe["transfers"], "retrieve" | "createReversal">;
};

export type RefundInput = {
  orderId: string;
  paymentIntentId: string;
  amountCents: number;
  reason: string;
  /** Clave única de esta devolución; por defecto, una por pedido (reembolso total). */
  key?: string;
  /**
   * Lo máximo que se recupera del creador. Sin límite, todo lo que quede de la
   * transferencia (reembolso total). En una devolución parcial, su parte
   * proporcional.
   */
  reverseCapCents?: number;
};

export type RefundResult = {
  refundId: string;
  /** Lo que se recupera de la cuenta del creador (0 si no había transferencia). */
  reversedCents: number;
};

/**
 * Reembolso de un pedido, total o parcial (SUP-05). Glivik devuelve el importe
 * al comprador y recupera del creador su parte: en un reembolso total, lo que
 * aún tenga de esa venta (la transferencia menos lo ya revertido); en uno
 * parcial, como mucho `reverseCapCents`. La comisión de Glivik no se le cobra al
 * creador: la asume la plataforma.
 *
 * Las claves de idempotencia hacen que repetir el botón no reembolse dos veces.
 * El pedido pasa a «Reembolsado» cuando Stripe avisa por el webhook.
 */
export async function refundOrder(
  stripe: RefundClient,
  input: RefundInput,
): Promise<RefundResult> {
  const key = input.key ?? input.orderId;
  const refund = await stripe.refunds.create(
    {
      payment_intent: input.paymentIntentId,
      amount: input.amountCents,
      reason: "requested_by_customer",
      metadata: { order_id: input.orderId, motivo: input.reason.slice(0, 450) },
    },
    { idempotencyKey: `reembolso-${key}` },
  );

  const intent = await stripe.paymentIntents.retrieve(input.paymentIntentId, {
    expand: ["latest_charge"],
  });
  const charge = intent.latest_charge;
  const transferId =
    charge && typeof charge !== "string"
      ? typeof charge.transfer === "string"
        ? charge.transfer
        : (charge.transfer?.id ?? null)
      : null;
  if (!transferId) return { refundId: refund.id, reversedCents: 0 };

  const transfer = await stripe.transfers.retrieve(transferId);
  const left = transfer.amount - transfer.amount_reversed;
  const pending =
    input.reverseCapCents === undefined
      ? left
      : Math.min(left, input.reverseCapCents);
  if (pending <= 0) return { refundId: refund.id, reversedCents: 0 };
  await stripe.transfers.createReversal(
    transferId,
    {
      amount: pending,
      metadata: { order_id: input.orderId, motivo: "reembolso" },
    },
    { idempotencyKey: `reembolso-transferencia-${key}` },
  );
  return { refundId: refund.id, reversedCents: pending };
}
