import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  handleStripeEvent,
  verifyStripeEvent,
  type WebhookDeps,
} from "./webhook";

const stripe = new Stripe("sk_test_simulado");
const SECRET = "whsec_simulado";

function event(
  type: string,
  object: Record<string, unknown>,
  extra: Record<string, unknown> = {},
) {
  return {
    id: `evt_${Math.random().toString(36).slice(2)}`,
    object: "event",
    type,
    data: { object },
    ...extra,
  } as unknown as Stripe.Event;
}

function fakeDeps(overrides: Partial<WebhookDeps> = {}) {
  const processed = new Set<string>();
  const deps = {
    alreadyProcessed: vi.fn(async (id: string) => processed.has(id)),
    markProcessed: vi.fn(async (id: string) => {
      processed.add(id);
    }),
    checkoutCompleted: vi.fn(async () => ({
      newlyPaid: true,
      transferReversalCents: 132,
    })),
    purchaseConfirmed: vi.fn(async () => {}),
    checkoutExpired: vi.fn(async () => {}),
    checkoutProcessing: vi.fn(async () => {}),
    checkoutFailed: vi.fn(async () => {}),
    chargeRefunded: vi.fn(async () => {}),
    disputeOpened: vi.fn(async () => {}),
    disputeClosed: vi.fn(async () => {}),
    accountUpdated: vi.fn(async () => {}),
    payoutFailed: vi.fn(async () => {}),
    disputeLost: vi.fn(async () => {}),
    reverseTransfer: vi.fn(async () => {}),
    ...overrides,
  } satisfies WebhookDeps;
  return deps;
}

const session = {
  id: "cs_test_1",
  object: "checkout.session",
  payment_status: "paid",
  payment_intent: "pi_test_1",
  amount_total: 900,
  total_details: { amount_tax: 156 },
  customer_details: { email: "ana@example.com" },
  metadata: { order_id: "pedido-1" },
  client_reference_id: "pedido-1",
};

describe("handleStripeEvent", () => {
  let deps: ReturnType<typeof fakeDeps>;
  beforeEach(() => {
    deps = fakeDeps();
  });

  it("pago completado: confirma el pedido y ajusta la transferencia", async () => {
    const e = event("checkout.session.completed", session);
    await expect(handleStripeEvent(e, deps)).resolves.toEqual({
      status: "processed",
      type: "checkout.session.completed",
    });
    expect(deps.checkoutCompleted).toHaveBeenCalledWith({
      orderId: "pedido-1",
      sessionId: "cs_test_1",
      paymentIntentId: "pi_test_1",
      amountTotal: 900,
      taxCents: 156,
    });
    expect(deps.reverseTransfer).toHaveBeenCalledWith(
      "pi_test_1",
      132,
      "pedido-1",
    );
    expect(deps.markProcessed).toHaveBeenCalledWith(
      e.id,
      "checkout.session.completed",
    );
  });

  it("envía «Gracias por tu compra» solo la primera vez que se paga", async () => {
    await handleStripeEvent(event("checkout.session.completed", session), deps);
    expect(deps.purchaseConfirmed).toHaveBeenCalledWith(
      "pedido-1",
      "ana@example.com",
    );
    deps = fakeDeps({
      checkoutCompleted: vi.fn(async () => ({
        newlyPaid: false,
        transferReversalCents: 0,
      })),
    });
    await handleStripeEvent(event("checkout.session.completed", session), deps);
    expect(deps.purchaseConfirmed).not.toHaveBeenCalled();
  });

  it("si el correo falla, el pago queda confirmado igual", async () => {
    deps = fakeDeps({
      purchaseConfirmed: vi.fn(async () => {
        throw new Error("Resend caído");
      }),
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const e = event("checkout.session.completed", session);
    await expect(handleStripeEvent(e, deps)).resolves.toMatchObject({
      status: "processed",
    });
    expect(deps.markProcessed).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("el mismo evento dos veces solo se procesa una", async () => {
    const e = event("checkout.session.completed", session);
    await handleStripeEvent(e, deps);
    await expect(handleStripeEvent(e, deps)).resolves.toEqual({
      status: "duplicate",
    });
    expect(deps.checkoutCompleted).toHaveBeenCalledTimes(1);
  });

  it("sin ajuste pendiente no toca la transferencia", async () => {
    deps = fakeDeps({
      checkoutCompleted: vi.fn(async () => ({
        newlyPaid: true,
        transferReversalCents: 0,
      })),
    });
    await handleStripeEvent(event("checkout.session.completed", session), deps);
    expect(deps.reverseTransfer).not.toHaveBeenCalled();
  });

  it("si algo falla, no se marca como procesado (Stripe lo reintentará)", async () => {
    deps = fakeDeps({
      reverseTransfer: vi.fn(async () => {
        throw new Error("Stripe caído");
      }),
    });
    const e = event("checkout.session.completed", session);
    await expect(handleStripeEvent(e, deps)).rejects.toThrow("Stripe caído");
    expect(deps.markProcessed).not.toHaveBeenCalled();
  });

  it("pago diferido aún sin cobrar: queda en proceso (ORD-04)", async () => {
    const e = event("checkout.session.completed", {
      ...session,
      payment_status: "unpaid",
    });
    await expect(handleStripeEvent(e, deps)).resolves.toMatchObject({
      status: "processed",
    });
    expect(deps.checkoutCompleted).not.toHaveBeenCalled();
    expect(deps.checkoutProcessing).toHaveBeenCalledWith(
      "pedido-1",
      session.id,
    );
    await handleStripeEvent(
      event("checkout.session.async_payment_succeeded", session),
      deps,
    );
    expect(deps.checkoutCompleted).toHaveBeenCalledTimes(1);
  });

  it("una sesión sin pedido es un error", async () => {
    const e = event("checkout.session.completed", {
      ...session,
      metadata: {},
      client_reference_id: null,
    });
    await expect(handleStripeEvent(e, deps)).rejects.toThrow();
  });

  it("sesión caducada: pedido caducado; pago diferido fallido: fallido", async () => {
    await handleStripeEvent(event("checkout.session.expired", session), deps);
    await handleStripeEvent(
      event("checkout.session.async_payment_failed", session),
      deps,
    );
    expect(deps.checkoutExpired).toHaveBeenCalledTimes(1);
    expect(deps.checkoutExpired).toHaveBeenCalledWith("pedido-1");
    expect(deps.checkoutFailed).toHaveBeenCalledTimes(1);
    expect(deps.checkoutFailed).toHaveBeenCalledWith("pedido-1");
  });

  it("reembolso total o parcial", async () => {
    await handleStripeEvent(
      event("charge.refunded", {
        id: "ch_1",
        payment_intent: "pi_test_1",
        refunded: true,
        amount_refunded: 900,
      }),
      deps,
    );
    await handleStripeEvent(
      event("charge.refunded", {
        id: "ch_2",
        payment_intent: { id: "pi_test_2" },
        refunded: false,
        amount_refunded: 300,
      }),
      deps,
    );
    expect(deps.chargeRefunded).toHaveBeenNthCalledWith(
      1,
      "pi_test_1",
      true,
      900,
    );
    expect(deps.chargeRefunded).toHaveBeenNthCalledWith(
      2,
      "pi_test_2",
      false,
      300,
    );
  });

  it("disputa abierta y cerrada (PAY-03, FIN-01)", async () => {
    await handleStripeEvent(
      event("charge.dispute.created", {
        id: "dp_1",
        payment_intent: "pi_test_1",
        amount: 900,
        status: "needs_response",
        evidence_details: { due_by: 1_800_000_000 },
      }),
      deps,
    );
    expect(deps.disputeOpened).toHaveBeenCalledWith(
      "pi_test_1",
      "dp_1",
      900,
      new Date(1_800_000_000_000).toISOString(),
    );
    for (const [id, status, won] of [
      ["dp_1", "lost", false],
      ["dp_2", "won", true],
      ["dp_3", "warning_closed", true],
    ] as const) {
      await handleStripeEvent(
        event("charge.dispute.closed", {
          id,
          payment_intent: { id: "pi_test_1" },
          amount: 900,
          status,
        }),
        deps,
      );
      expect(deps.disputeClosed).toHaveBeenLastCalledWith("pi_test_1", id, won);
    }
    // Solo la perdida recupera la parte del creador (C25).
    expect(deps.disputeLost).toHaveBeenCalledTimes(1);
    expect(deps.disputeLost).toHaveBeenCalledWith("pi_test_1", "dp_1");
  });

  it("disputa sin pago asociado: se ignora", async () => {
    await expect(
      handleStripeEvent(
        event("charge.dispute.created", {
          id: "dp_x",
          payment_intent: null,
          amount: 900,
        }),
        deps,
      ),
    ).resolves.toMatchObject({ status: "ignored" });
  });

  it("cuenta del creador actualizada", async () => {
    await handleStripeEvent(
      event("account.updated", {
        id: "acct_1",
        charges_enabled: true,
        payouts_enabled: false,
      }),
      deps,
    );
    expect(deps.accountUpdated).toHaveBeenCalledWith("acct_1", true, false);
  });

  it("transferencia al banco fallida", async () => {
    await handleStripeEvent(
      event(
        "payout.failed",
        { id: "po_1", failure_code: "account_closed" },
        { account: "acct_1" },
      ),
      deps,
    );
    expect(deps.payoutFailed).toHaveBeenCalledWith(
      "acct_1",
      "po_1",
      "account_closed",
    );
  });

  it("pagos de otro entorno (marca `scope`) se ignoran sin tocar nada", async () => {
    const ajeno = event("checkout.session.completed", {
      ...session,
      metadata: { order_id: "pedido-1", scope: "e2e" },
    });
    await expect(handleStripeEvent(ajeno, deps)).resolves.toEqual({
      status: "ignored",
      type: "checkout.session.completed",
    });
    const reembolsoAjeno = event("charge.refunded", {
      id: "ch_1",
      payment_intent: "pi_test_1",
      refunded: true,
      amount_refunded: 900,
      metadata: { scope: "e2e" },
    });
    await expect(handleStripeEvent(reembolsoAjeno, deps)).resolves.toEqual({
      status: "ignored",
      type: "charge.refunded",
    });
    expect(deps.checkoutCompleted).not.toHaveBeenCalled();
    expect(deps.chargeRefunded).not.toHaveBeenCalled();
    expect(deps.markProcessed).not.toHaveBeenCalled();

    // El entorno de las pruebas atiende los suyos e ignora los que no llevan marca.
    await expect(handleStripeEvent(ajeno, deps, "e2e")).resolves.toMatchObject({
      status: "processed",
    });
    await expect(
      handleStripeEvent(
        event("checkout.session.completed", session),
        deps,
        "e2e",
      ),
    ).resolves.toMatchObject({ status: "ignored" });
    expect(deps.checkoutCompleted).toHaveBeenCalledTimes(1);
  });

  it("las cuentas de creadores no llevan marca: se atienden en cualquier entorno", async () => {
    await expect(
      handleStripeEvent(
        event("account.updated", {
          id: "acct_1",
          charges_enabled: true,
          payouts_enabled: true,
        }),
        deps,
        "e2e",
      ),
    ).resolves.toMatchObject({ status: "processed" });
  });

  it("otros eventos se ignoran sin registrarlos", async () => {
    await expect(
      handleStripeEvent(event("customer.created", { id: "cus_1" }), deps),
    ).resolves.toEqual({
      status: "ignored",
      type: "customer.created",
    });
    expect(deps.markProcessed).not.toHaveBeenCalled();
  });
});

describe("verifyStripeEvent", () => {
  const payload = JSON.stringify(event("checkout.session.completed", session));

  it("acepta un evento firmado con alguno de los secretos", () => {
    const header = stripe.webhooks.generateTestHeaderString({
      payload,
      secret: "whsec_connect",
    });
    const verified = verifyStripeEvent(stripe, payload, header, [
      SECRET,
      "whsec_connect",
    ]);
    expect(verified?.type).toBe("checkout.session.completed");
  });

  it("rechaza firmas ausentes, falsas o de un payload alterado", () => {
    const header = stripe.webhooks.generateTestHeaderString({
      payload,
      secret: SECRET,
    });
    expect(verifyStripeEvent(stripe, payload, null, [SECRET])).toBeNull();
    expect(
      verifyStripeEvent(stripe, payload, header, ["whsec_otro"]),
    ).toBeNull();
    expect(
      verifyStripeEvent(stripe, payload.replace("900", "1"), header, [SECRET]),
    ).toBeNull();
  });
});
