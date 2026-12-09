import "server-only";
import type Stripe from "stripe";
import type { AdminClient } from "@/lib/supabase/admin";
import type { ReconcileDeps, StripePayment } from "./reconcile";
import { completeSession } from "./webhook";
import { webhookDeps } from "./webhook-deps";

function fail(what: string, error: { message: string } | null): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

/** Como mucho, cargos o transferencias que se leen por ejecución. */
const MAX_LISTED = 2000;

function idOf(value: string | { id: string } | null | undefined) {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

function fromCharge(
  charge: Stripe.Charge,
  disputes: ReadonlyMap<string, string[]>,
): StripePayment | null {
  const pi = idOf(charge.payment_intent);
  if (!pi) return null;
  const transfer =
    charge.transfer && typeof charge.transfer !== "string"
      ? charge.transfer
      : null;
  return {
    paymentIntentId: pi,
    created: charge.created,
    succeeded: charge.status === "succeeded" && charge.paid,
    amount: charge.amount,
    currency: charge.currency,
    refunded: charge.amount_refunded,
    transferNet: transfer ? transfer.amount - transfer.amount_reversed : null,
    disputeIds: disputes.get(pi) ?? [],
    orderId: charge.metadata?.order_id ?? null,
  };
}

async function disputesSince(stripe: Stripe, since: Date) {
  const byIntent = new Map<string, string[]>();
  for await (const dispute of stripe.disputes.list({
    created: { gte: Math.floor(since.getTime() / 1000) },
    limit: 100,
  })) {
    const pi = idOf(dispute.payment_intent);
    if (pi) byIntent.set(pi, [...(byIntent.get(pi) ?? []), dispute.id]);
  }
  return byIntent;
}

/** Efectos reales de la conciliación: Stripe (solo lectura) y base de datos. */
export function reconcileDeps(db: AdminClient, stripe: Stripe): ReconcileDeps {
  return {
    async start(since) {
      const { data, error } = await db.rpc("reconciliation_start", {
        since: since.toISOString(),
      });
      fail("Empezar la conciliación", error);
      if (!data) throw new Error("Empezar la conciliación: sin identificador");
      return data;
    },
    async stuckOrders() {
      const { data, error } = await db.rpc("reconciliation_stuck_orders", {
        max_count: 100,
      });
      fail("Leer pagos atascados", error);
      return (data ?? []).map((o) => ({
        id: o.id,
        status: o.status,
        sessionId: o.session_id,
      }));
    },
    async sessionState(sessionId) {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.status === "expired") return { state: "expired" };
      if (
        session.status === "complete" &&
        (session.payment_status === "paid" ||
          session.payment_status === "no_payment_required")
      )
        return { state: "paid" };
      return { state: "open" };
    },
    async confirmFromSession(sessionId) {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const paymentIntentId = idOf(session.payment_intent);
      if (!paymentIntentId) throw new Error("La sesión no tiene pago");
      // El mismo camino que el aviso de Stripe: acceso, libro y correos, sin duplicar.
      await completeSession(session, webhookDeps(db, stripe));
      return { paymentIntentId };
    },
    async expireOrder(orderId) {
      const { error } = await db.rpc("stripe_checkout_expired", {
        target: orderId,
      });
      fail("Caducar pedido", error);
    },
    async recentPayments(since) {
      const disputes = await disputesSince(stripe, since);
      const payments: StripePayment[] = [];
      let seen = 0;
      for await (const charge of stripe.charges.list({
        created: { gte: Math.floor(since.getTime() / 1000) },
        limit: 100,
        expand: ["data.transfer"],
      })) {
        if (++seen > MAX_LISTED) break;
        const payment = fromCharge(charge, disputes);
        if (payment) payments.push(payment);
      }
      return payments;
    },
    async paymentsByRef(refs) {
      const payments: StripePayment[] = [];
      for (const ref of refs) {
        let intent: Stripe.PaymentIntent;
        try {
          intent = await stripe.paymentIntents.retrieve(ref, {
            expand: ["latest_charge.transfer"],
          });
        } catch (error) {
          // Un pago que Stripe no conoce: el pedido queda «sin cobro en Stripe».
          if ((error as { code?: string }).code === "resource_missing")
            continue;
          throw error;
        }
        const charge =
          intent.latest_charge && typeof intent.latest_charge !== "string"
            ? intent.latest_charge
            : null;
        const disputes: string[] = [];
        for await (const d of stripe.disputes.list({
          payment_intent: ref,
          limit: 100,
        }))
          disputes.push(d.id);
        const payment = charge
          ? fromCharge(charge, new Map([[ref, disputes]]))
          : null;
        payments.push(
          payment ?? {
            paymentIntentId: ref,
            created: intent.created,
            succeeded: false,
            amount: intent.amount,
            currency: intent.currency,
            refunded: 0,
            transferNet: null,
            disputeIds: disputes,
            orderId: intent.metadata?.order_id ?? null,
          },
        );
      }
      return payments;
    },
    async extraRefs(since) {
      const { data, error } = await db.rpc("reconciliation_refs", {
        since: since.toISOString(),
      });
      fail("Leer pagos a revisar", error);
      return (data ?? []).filter((ref): ref is string => Boolean(ref));
    },
    async orders(refs) {
      if (refs.length === 0) return [];
      const { data, error } = await db.rpc("reconciliation_orders", { refs });
      fail("Leer pedidos y libro", error);
      return (data ?? []).map((o) => ({
        orderId: o.order_id,
        paymentIntentId: o.payment_intent,
        status: o.status,
        amountCents: o.amount_cents,
        currency: o.currency,
        refundedCents: o.refunded_cents,
        statusChangedAt: o.status_changed_at,
        ledgerSaleCents: Number(o.ledger_sale_cents),
        ledgerRefundCents: Number(o.ledger_refund_cents),
        ledgerTransferCents: Number(o.ledger_transfer_cents),
        ledgerDisputes: o.ledger_disputes ?? [],
      }));
    },
    async recentPayouts(since) {
      const payouts = [];
      for await (const p of stripe.payouts.list({
        created: { gte: Math.floor(since.getTime() / 1000) },
        limit: 100,
      })) {
        payouts.push({
          id: p.id,
          status: p.status,
          amount: p.amount,
          failureCode: p.failure_code,
        });
        if (payouts.length >= MAX_LISTED) break;
      }
      return payouts;
    },
    async finish({ run, findings, checked, recovered, failure }) {
      const { data, error } = await db.rpc("reconciliation_finish", {
        run,
        findings,
        checked_refs: checked,
        recovered_count: recovered,
        failure: failure ?? undefined,
      });
      fail("Guardar la conciliación", error);
      return data ?? 0;
    },
  };
}
