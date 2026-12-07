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
};

export type RefundResult = {
  refundId: string;
  /** Lo que se recupera de la cuenta del creador (0 si no había transferencia). */
  reversedCents: number;
};

/**
 * Reembolso total de un pedido. Arca devuelve el pago completo al comprador y
 * recupera del creador lo que aún tenga de esa venta (la transferencia menos lo
 * ya revertido por el ajuste de IVA). La comisión de Arca no se le cobra al
 * creador: la asume la plataforma.
 *
 * Las claves de idempotencia hacen que repetir el botón no reembolse dos veces.
 * El pedido pasa a «Reembolsado» cuando Stripe avisa por el webhook.
 */
export async function refundOrder(
  stripe: RefundClient,
  input: RefundInput,
): Promise<RefundResult> {
  const refund = await stripe.refunds.create(
    {
      payment_intent: input.paymentIntentId,
      amount: input.amountCents,
      reason: "requested_by_customer",
      metadata: { order_id: input.orderId, motivo: input.reason.slice(0, 450) },
    },
    { idempotencyKey: `reembolso-${input.orderId}` },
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
  const pending = transfer.amount - transfer.amount_reversed;
  if (pending <= 0) return { refundId: refund.id, reversedCents: 0 };
  await stripe.transfers.createReversal(
    transferId,
    {
      amount: pending,
      metadata: { order_id: input.orderId, motivo: "reembolso" },
    },
    { idempotencyKey: `reembolso-transferencia-${input.orderId}` },
  );
  return { refundId: refund.id, reversedCents: pending };
}
