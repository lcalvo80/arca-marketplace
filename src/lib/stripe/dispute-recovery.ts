import type Stripe from "stripe";

/** Lo mínimo de Stripe que usa la recuperación: así se prueba sin red. */
export type RecoveryClient = {
  paymentIntents: Pick<Stripe["paymentIntents"], "retrieve">;
  transfers: Pick<
    Stripe["transfers"],
    "retrieve" | "listReversals" | "createReversal"
  >;
};

/** Transferencia al creador de un pago, o null si aún no la hay. */
export async function transferOf(
  stripe: Pick<RecoveryClient, "paymentIntents">,
  paymentIntentId: string,
): Promise<string | null> {
  const intent = await stripe.paymentIntents.retrieve(paymentIntentId, {
    expand: ["latest_charge"],
  });
  const charge = intent.latest_charge;
  if (!charge || typeof charge === "string") return null;
  return typeof charge.transfer === "string"
    ? charge.transfer
    : (charge.transfer?.id ?? null);
}

/**
 * Disputa perdida (C25): recupera del creador su parte (`dueCents`) revirtiendo
 * la transferencia de ese pago. No se pasa de lo que queda por revertir. Si la
 * cuenta del creador no tiene saldo, queda en negativo y Stripe lo descuenta de
 * sus próximas ventas (sin reservas, ADR 0009).
 *
 * Si un aviso anterior ya la revirtió, no repite: devuelve lo que se revirtió
 * para que se anote. Devuelve los céntimos recuperados (0 si nada).
 */
export async function recoverDisputeShare(
  stripe: RecoveryClient,
  input: { paymentIntentId: string; disputeId: string; dueCents: number },
): Promise<number> {
  if (input.dueCents <= 0) return 0;
  const transferId = await transferOf(stripe, input.paymentIntentId);
  if (!transferId) return 0;

  const done = await stripe.transfers.listReversals(transferId, { limit: 100 });
  const previous = done.data.find(
    (r) => r.metadata?.dispute_id === input.disputeId,
  );
  if (previous) return previous.amount;

  const transfer = await stripe.transfers.retrieve(transferId);
  const amount = Math.min(
    input.dueCents,
    transfer.amount - transfer.amount_reversed,
  );
  if (amount <= 0) return 0;
  await stripe.transfers.createReversal(
    transferId,
    {
      amount,
      metadata: { dispute_id: input.disputeId, motivo: "disputa-perdida" },
    },
    { idempotencyKey: `disputa-${input.disputeId}` },
  );
  return amount;
}
