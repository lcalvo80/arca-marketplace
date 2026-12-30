import "server-only";
import type Stripe from "stripe";
import { reportError } from "@/lib/observability/report";
import type { AdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import {
  runRefund,
  type RefundOperation,
  type RefundOutcome,
  type RefundStore,
} from "./refund";

type Fn = Database["public"]["Functions"];
type OpenRow = Fn["refund_operations_open"]["Returns"][number];

function check(what: string, error: { message: string } | null): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

export function refundStore(db: AdminClient): RefundStore {
  return {
    async sent(target, refund) {
      const { error } = await db.rpc("refund_operation_sent", {
        target,
        refund,
      });
      check("Anotar la devolución", error);
    },
    async rejected(target) {
      const { error } = await db.rpc("refund_operation_rejected", { target });
      if (error) await reportError(error, "stripe-refund", { target });
    },
    async done(target, cents) {
      const { error } = await db.rpc("refund_operation_done", {
        target,
        cents,
      });
      check("Anotar lo recuperado del creador", error);
    },
    async failed(target) {
      const { error } = await db.rpc("refund_operation_failed", { target });
      if (error) await reportError(error, "stripe-refund", { target });
    },
  };
}

export function toOperation(row: OpenRow): RefundOperation {
  return {
    id: row.id,
    orderId: row.order_id,
    paymentIntentId: row.payment_intent,
    amountCents: row.amount_cents,
    creatorShareCents: row.creator_share_cents,
    refundId: row.stripe_refund_id,
  };
}

/** Guarda la operación (o recupera la que esté a medias) y la ejecuta. */
export async function sendRefund(
  db: AdminClient,
  stripe: Stripe,
  input: {
    orderId: string;
    requestId: string | null;
    paymentIntentId: string;
    amountCents: number;
    creatorShareCents: number | null;
    reason: string;
  },
): Promise<RefundOutcome> {
  const { data: op, error } = await db.rpc("refund_operation_open", {
    target_order: input.orderId,
    target_request: input.requestId,
    amount: input.amountCents,
    share: input.creatorShareCents,
  });
  check("Guardar la devolución", error);
  if (!op) throw new Error("Guardar la devolución: sin respuesta");
  return runRefund(
    stripe,
    refundStore(db),
    toOperation({ ...op, payment_intent: input.paymentIntentId }),
    { reason: input.reason, send: true },
  );
}

/**
 * Termina las devoluciones que quedaron a medias (conciliación diaria y
 * «Conciliar ahora»). No envía dinero al comprador: solo completa lo que ya
 * está en Stripe. Devuelve cuántas siguen pendientes.
 */
export async function finishRefunds(
  db: AdminClient,
  stripe: Stripe,
): Promise<{ finished: number; pending: number }> {
  const { data, error } = await db.rpc("refund_operations_open");
  check("Leer devoluciones a medias", error);
  let finished = 0;
  let pending = 0;
  for (const row of data ?? []) {
    const outcome = await runRefund(stripe, refundStore(db), toOperation(row), {
      reason: "",
      send: false,
    });
    if (outcome.state === "done") finished += 1;
    else {
      pending += 1;
      await reportError(
        "error" in outcome
          ? outcome.error
          : new Error("Devolución aprobada que no llegó a Stripe"),
        "stripe-refund",
        { order_id: row.order_id },
      );
    }
  }
  return { finished, pending };
}
