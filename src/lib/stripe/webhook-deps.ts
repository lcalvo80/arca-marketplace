import "server-only";
import { EVENTS } from "@/lib/observability/events";
import { trackServer } from "@/lib/observability/server-events";
import type Stripe from "stripe";
import { siteConfig } from "@/config/site";
import { readEmailConfig } from "@/lib/email/config";
import { purchaseEmail } from "@/lib/email/messages";
import { localesOf, notifySale } from "@/lib/email/notify";
import { sendEmail } from "@/lib/email/send";
import type { AdminClient } from "@/lib/supabase/admin";
import { recoverDisputeShare, transferOf } from "./dispute-recovery";
import { reportError } from "@/lib/observability/report";
import { saveDisputeEvidence } from "./dispute";
import type { WebhookDeps } from "./webhook";

function fail(what: string, error: { message: string } | null): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

/** Deja las pruebas como borrador en Stripe y anota el resultado. */
async function prepareDispute(
  db: AdminClient,
  stripe: Stripe,
  disputeId: string,
): Promise<void> {
  let failure: string | null = null;
  try {
    const { data, error } = await db.rpc("dispute_facts", {
      dispute: disputeId,
    });
    fail("Leer datos de la disputa", error);
    await saveDisputeEvidence(stripe, data, siteConfig.url, false);
  } catch (err) {
    failure = err instanceof Error ? err.message : String(err);
    await reportError(err, "stripe-dispute-evidence", { dispute: disputeId });
  }
  const { error } = await db.rpc("dispute_case_prepared", {
    dispute: disputeId,
    failure: failure ?? undefined,
  });
  if (error) {
    await reportError(error, "stripe-dispute-evidence", { dispute: disputeId });
  }
}

/** Efectos reales del webhook: base de datos con la clave secreta y API de Stripe. */
export function webhookDeps(db: AdminClient, stripe: Stripe): WebhookDeps {
  return {
    async alreadyProcessed(eventId) {
      const { data, error } = await db
        .from("stripe_events")
        .select("id")
        .eq("id", eventId)
        .maybeSingle();
      fail("Leer eventos", error);
      return data !== null;
    },
    async markProcessed(eventId, type) {
      const { error } = await db
        .from("stripe_events")
        .upsert(
          { id: eventId, type },
          { onConflict: "id", ignoreDuplicates: true },
        );
      fail("Registrar evento", error);
    },
    async checkoutCompleted(input) {
      const { data, error } = await db
        .rpc("stripe_checkout_completed", {
          target: input.orderId,
          session_id: input.sessionId,
          payment_intent: input.paymentIntentId,
          amount_total: input.amountTotal ?? 0,
          tax: input.taxCents,
        })
        .single();
      fail("Confirmar pago", error);
      return {
        newlyPaid: data?.newly_paid ?? false,
        transferReversalCents: data?.transfer_reversal_cents ?? 0,
      };
    },
    async purchaseConfirmed(orderId, email) {
      await notifySale(orderId);
      const { data, error } = await db
        .from("orders")
        .select(
          "amount_cents, currency, withdrawal_waiver_accepted_at, terms_version, refunds_version, artifact:artifacts (title, slug)",
        )
        .eq("id", orderId)
        .single();
      fail("Leer pedido", error);
      if (!data?.artifact) return;
      await trackServer(EVENTS.purchaseCompleted, {
        artifact: data.artifact.slug,
        amount_cents: data.amount_cents,
        currency: data.currency,
      });
      const config = readEmailConfig();
      if (!config || !email) return;
      await sendEmail(
        config,
        email,
        await purchaseEmail({
          title: data.artifact.title,
          amountCents: data.amount_cents,
          currency: data.currency,
          orderId,
          siteUrl: siteConfig.url,
          locale: (await localesOf(db, [email]))(email),
          consent: {
            waiverAcceptedAt: data.withdrawal_waiver_accepted_at,
            termsVersion: data.terms_version,
            refundsVersion: data.refunds_version,
          },
        }),
        { idempotencyKey: `compra-${orderId}` },
      );
    },
    async checkoutExpired(orderId) {
      const { error } = await db.rpc("stripe_checkout_expired", {
        target: orderId,
      });
      fail("Caducar pedido", error);
    },
    async checkoutProcessing(orderId, sessionId) {
      const { error } = await db.rpc("stripe_checkout_processing", {
        target: orderId,
        session_id: sessionId,
      });
      fail("Pedido en proceso", error);
    },
    async checkoutFailed(orderId) {
      const { error } = await db.rpc("stripe_checkout_failed", {
        target: orderId,
      });
      fail("Pago fallido", error);
    },
    async chargeRefunded(paymentIntentId, fully, refundedCents) {
      const { error } = await db.rpc("stripe_charge_refunded", {
        payment_intent: paymentIntentId,
        fully,
        refunded_total: refundedCents,
      });
      fail("Registrar reembolso", error);
    },
    async disputeOpened(paymentIntentId, disputeId, amountCents, dueBy) {
      const { error } = await db.rpc("stripe_dispute_opened", {
        payment_intent: paymentIntentId,
        dispute: disputeId,
        amount: amountCents,
        due_by: dueBy ?? undefined,
      });
      fail("Abrir disputa", error);
      // Ficha de la disputa y borrador de pruebas en Stripe (SUP-05). Un fallo
      // aquí no frena el webhook: finanzas lo ve en /admin/disputas.
      const opened = await db.rpc("dispute_case_open", {
        dispute: disputeId,
        payment_intent: paymentIntentId,
        amount: amountCents,
        due_by: dueBy ?? undefined,
      });
      fail("Abrir ficha de la disputa", opened.error);
      if (opened.data) await prepareDispute(db, stripe, disputeId);
    },
    async disputeClosed(paymentIntentId, disputeId, won) {
      const { error } = await db.rpc("stripe_dispute_closed", {
        payment_intent: paymentIntentId,
        dispute: disputeId,
        won,
      });
      fail("Cerrar disputa", error);
      const closed = await db.rpc("dispute_case_closed", {
        dispute: disputeId,
        won,
      });
      fail("Cerrar ficha de la disputa", closed.error);
    },
    async accountUpdated(accountId, charges, payouts) {
      const { error } = await db.rpc("stripe_account_updated", {
        account: accountId,
        charges,
        payouts,
      });
      fail("Actualizar cuenta", error);
    },
    async payoutFailed(accountId, payoutId, reason) {
      const { error } = await db.rpc("stripe_payout_failed", {
        account: accountId,
        payout: payoutId,
        reason,
      });
      fail("Registrar transferencia fallida", error);
    },
    async disputeLost(paymentIntentId, disputeId) {
      const { data, error } = await db.rpc("dispute_recovery", {
        dispute: disputeId,
      });
      fail("Calcular lo que se recupera de la disputa", error);
      const recovered = await recoverDisputeShare(stripe, {
        paymentIntentId,
        disputeId,
        dueCents: data?.[0]?.cents ?? 0,
      });
      if (recovered <= 0) return;
      const posted = await db.rpc("ledger_dispute_reversed", {
        dispute: disputeId,
        cents: recovered,
      });
      fail("Anotar lo recuperado de la disputa", posted.error);
    },
    async reverseTransfer(paymentIntentId, amountCents, orderId) {
      const transferId = await transferOf(stripe, paymentIntentId);
      if (!transferId)
        throw new Error("El pago aún no tiene transferencia al creador");
      const transfer = await stripe.transfers.retrieve(transferId);
      const pending = amountCents - transfer.amount_reversed;
      if (pending <= 0) return;
      await stripe.transfers.createReversal(
        transferId,
        {
          amount: pending,
          metadata: { order_id: orderId, motivo: "iva-y-comision" },
        },
        { idempotencyKey: `ajuste-${orderId}-${transfer.amount_reversed}` },
      );
    },
  };
}
