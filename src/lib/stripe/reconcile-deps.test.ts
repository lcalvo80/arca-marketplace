import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminClient } from "@/lib/supabase/admin";

vi.mock("server-only", () => ({}));
const completeSession = vi.fn();
vi.mock("./webhook", () => ({
  completeSession: (...a: unknown[]) => completeSession(...a),
}));
vi.mock("./webhook-deps", () => ({ webhookDeps: () => ({ fake: true }) }));

const { reconcileDeps } = await import("./reconcile-deps");

/** Una lista de Stripe: se recorre con `for await`. */
function list<T>(items: T[]) {
  return {
    async *[Symbol.asyncIterator]() {
      yield* items;
    },
  };
}

type RpcResult = { data: unknown; error: { message: string } | null };

function setup(rpcResults: Record<string, RpcResult> = {}) {
  const rpc = vi.fn(
    async (name: string) => rpcResults[name] ?? { data: null, error: null },
  );
  const stripe = {
    checkout: { sessions: { retrieve: vi.fn() } },
    disputes: { list: vi.fn(() => list<object>([])) },
    charges: { list: vi.fn(() => list<object>([])) },
    paymentIntents: { retrieve: vi.fn() },
    payouts: { list: vi.fn(() => list<object>([])) },
  };
  const deps = reconcileDeps(
    { rpc } as unknown as AdminClient,
    stripe as unknown as Stripe,
  );
  return { deps, rpc, stripe };
}

const since = new Date("2026-12-01T00:00:00Z");
const sinceSecs = Math.floor(since.getTime() / 1000);

function charge(over: Partial<Record<string, unknown>> = {}) {
  return {
    payment_intent: "pi_1",
    created: 100,
    status: "succeeded",
    paid: true,
    amount: 1200,
    currency: "eur",
    amount_refunded: 0,
    transfer: { amount: 960, amount_reversed: 60 },
    metadata: { order_id: "o1" },
    ...over,
  };
}

describe("reconcileDeps: base de datos", () => {
  beforeEach(() => completeSession.mockReset());

  it("start abre la ejecución y falla sin identificador o con error", async () => {
    const ok = setup({
      reconciliation_start: { data: "run1", error: null },
    });
    await expect(ok.deps.start(since)).resolves.toBe("run1");
    expect(ok.rpc).toHaveBeenCalledWith("reconciliation_start", {
      since: since.toISOString(),
    });
    await expect(setup().deps.start(since)).rejects.toThrow(
      "sin identificador",
    );
    const bad = setup({
      reconciliation_start: { data: null, error: { message: "caída" } },
    });
    await expect(bad.deps.start(since)).rejects.toThrow(
      "Empezar la conciliación: caída",
    );
  });

  it("stuckOrders traduce los pedidos atascados", async () => {
    const { deps, rpc } = setup({
      reconciliation_stuck_orders: {
        data: [{ id: "o1", status: "pending", session_id: "cs_1" }],
        error: null,
      },
    });
    await expect(deps.stuckOrders()).resolves.toEqual([
      { id: "o1", status: "pending", sessionId: "cs_1" },
    ]);
    expect(rpc).toHaveBeenCalledWith("reconciliation_stuck_orders", {
      max_count: 100,
    });
    await expect(setup().deps.stuckOrders()).resolves.toEqual([]);
  });

  it("expireOrder caduca el pedido y avisa si falla", async () => {
    const { deps, rpc } = setup();
    await deps.expireOrder("o1");
    expect(rpc).toHaveBeenCalledWith("stripe_checkout_expired", {
      target: "o1",
    });
    const bad = setup({
      stripe_checkout_expired: { data: null, error: { message: "no" } },
    });
    await expect(bad.deps.expireOrder("o1")).rejects.toThrow(
      "Caducar pedido: no",
    );
  });

  it("extraRefs descarta referencias vacías", async () => {
    const { deps } = setup({
      reconciliation_refs: { data: ["pi_1", null, "", "pi_2"], error: null },
    });
    await expect(deps.extraRefs(since)).resolves.toEqual(["pi_1", "pi_2"]);
    await expect(setup().deps.extraRefs(since)).resolves.toEqual([]);
  });

  it("orders no consulta sin referencias y convierte los importes del libro", async () => {
    const empty = setup();
    await expect(empty.deps.orders([])).resolves.toEqual([]);
    expect(empty.rpc).not.toHaveBeenCalled();

    const { deps, rpc } = setup({
      reconciliation_orders: {
        data: [
          {
            order_id: "o1",
            payment_intent: "pi_1",
            status: "paid",
            amount_cents: 1200,
            currency: "EUR",
            refunded_cents: 0,
            status_changed_at: "2026-12-02T00:00:00Z",
            ledger_sale_cents: "1200",
            ledger_refund_cents: "0",
            ledger_transfer_cents: "960",
            ledger_disputes: null,
          },
        ],
        error: null,
      },
    });
    await expect(deps.orders(["pi_1"])).resolves.toEqual([
      {
        orderId: "o1",
        paymentIntentId: "pi_1",
        status: "paid",
        amountCents: 1200,
        currency: "EUR",
        refundedCents: 0,
        statusChangedAt: "2026-12-02T00:00:00Z",
        ledgerSaleCents: 1200,
        ledgerRefundCents: 0,
        ledgerTransferCents: 960,
        ledgerDisputes: [],
      },
    ]);
    expect(rpc).toHaveBeenCalledWith("reconciliation_orders", {
      refs: ["pi_1"],
    });
  });

  it("finish guarda el resultado y devuelve las incidencias abiertas", async () => {
    const { deps, rpc } = setup({
      reconciliation_finish: { data: 3, error: null },
    });
    const input = {
      run: "run1",
      findings: [],
      checked: ["pi_1"],
      recovered: 1,
      failure: null,
    };
    await expect(deps.finish(input)).resolves.toBe(3);
    expect(rpc).toHaveBeenCalledWith("reconciliation_finish", {
      run: "run1",
      findings: [],
      checked_refs: ["pi_1"],
      recovered_count: 1,
      failure: undefined,
    });
    await expect(setup().deps.finish(input)).resolves.toBe(0);
  });
});

describe("reconcileDeps: Stripe (solo lectura)", () => {
  it("sessionState distingue caducada, pagada y abierta", async () => {
    const { deps, stripe } = setup();
    const retrieve = stripe.checkout.sessions.retrieve;
    retrieve.mockResolvedValueOnce({ status: "expired" });
    await expect(deps.sessionState("cs")).resolves.toEqual({
      state: "expired",
    });
    retrieve.mockResolvedValueOnce({
      status: "complete",
      payment_status: "paid",
    });
    await expect(deps.sessionState("cs")).resolves.toEqual({ state: "paid" });
    retrieve.mockResolvedValueOnce({
      status: "complete",
      payment_status: "no_payment_required",
    });
    await expect(deps.sessionState("cs")).resolves.toEqual({ state: "paid" });
    retrieve.mockResolvedValueOnce({
      status: "complete",
      payment_status: "unpaid",
    });
    await expect(deps.sessionState("cs")).resolves.toEqual({ state: "open" });
  });

  it("confirmFromSession usa el mismo camino que el aviso de Stripe", async () => {
    const { deps, stripe } = setup();
    const session = { id: "cs", payment_intent: { id: "pi_1" } };
    stripe.checkout.sessions.retrieve.mockResolvedValueOnce(session);
    await expect(deps.confirmFromSession("cs")).resolves.toEqual({
      paymentIntentId: "pi_1",
    });
    expect(completeSession).toHaveBeenCalledWith(session, { fake: true });

    stripe.checkout.sessions.retrieve.mockResolvedValueOnce({
      payment_intent: null,
    });
    await expect(deps.confirmFromSession("cs")).rejects.toThrow(
      "La sesión no tiene pago",
    );
  });

  it("recentPayments une cargos, transferencias y disputas", async () => {
    const { deps, stripe } = setup();
    stripe.disputes.list.mockReturnValueOnce(
      list([
        { id: "dp_1", payment_intent: "pi_1" },
        { id: "dp_2", payment_intent: { id: "pi_1" } },
        { id: "dp_3", payment_intent: null },
      ]),
    );
    stripe.charges.list.mockReturnValueOnce(
      list([
        charge(),
        charge({
          payment_intent: { id: "pi_2" },
          status: "failed",
          paid: false,
          transfer: "tr_sin_expandir",
          metadata: {},
        }),
        charge({ payment_intent: null }),
      ]),
    );
    await expect(deps.recentPayments(since)).resolves.toEqual([
      {
        paymentIntentId: "pi_1",
        created: 100,
        succeeded: true,
        amount: 1200,
        currency: "eur",
        refunded: 0,
        transferNet: 900,
        disputeIds: ["dp_1", "dp_2"],
        orderId: "o1",
      },
      {
        paymentIntentId: "pi_2",
        created: 100,
        succeeded: false,
        amount: 1200,
        currency: "eur",
        refunded: 0,
        transferNet: null,
        disputeIds: [],
        orderId: null,
      },
    ]);
    expect(stripe.charges.list).toHaveBeenCalledWith({
      created: { gte: sinceSecs },
      limit: 100,
      expand: ["data.transfer"],
    });
  });

  it("recentPayments no lee más de 2000 cargos por ejecución", async () => {
    const { deps, stripe } = setup();
    stripe.charges.list.mockReturnValueOnce(
      list(
        Array.from({ length: 2005 }, (_, i) =>
          charge({ payment_intent: `pi_${i}` }),
        ),
      ),
    );
    expect(await deps.recentPayments(since)).toHaveLength(2000);
  });

  it("paymentsByRef lee cada pago y su cargo", async () => {
    const { deps, stripe } = setup();
    stripe.paymentIntents.retrieve
      .mockResolvedValueOnce({ latest_charge: charge(), created: 1 })
      .mockResolvedValueOnce({
        latest_charge: "ch_sin_expandir",
        created: 7,
        amount: 500,
        currency: "eur",
        metadata: { order_id: "o2" },
      });
    stripe.disputes.list
      .mockReturnValueOnce(list([{ id: "dp_9" }]))
      .mockReturnValueOnce(list([]));
    const payments = await deps.paymentsByRef(["pi_1", "pi_2"]);
    expect(payments[0]).toMatchObject({
      paymentIntentId: "pi_1",
      succeeded: true,
      disputeIds: ["dp_9"],
      transferNet: 900,
    });
    expect(payments[1]).toEqual({
      paymentIntentId: "pi_2",
      created: 7,
      succeeded: false,
      amount: 500,
      currency: "eur",
      refunded: 0,
      transferNet: null,
      disputeIds: [],
      orderId: "o2",
    });
    expect(stripe.paymentIntents.retrieve).toHaveBeenCalledWith("pi_1", {
      expand: ["latest_charge.transfer"],
    });
  });

  it("paymentsByRef salta los pagos que Stripe no conoce y propaga otros errores", async () => {
    const { deps, stripe } = setup();
    stripe.paymentIntents.retrieve.mockRejectedValueOnce({
      code: "resource_missing",
    });
    await expect(deps.paymentsByRef(["pi_x"])).resolves.toEqual([]);
    stripe.paymentIntents.retrieve.mockRejectedValueOnce(new Error("red"));
    await expect(deps.paymentsByRef(["pi_y"])).rejects.toThrow("red");
  });

  it("recentPayouts resume los pagos a la cuenta bancaria", async () => {
    const { deps, stripe } = setup();
    stripe.payouts.list.mockReturnValueOnce(
      list([
        { id: "po_1", status: "paid", amount: 900, failure_code: null },
        {
          id: "po_2",
          status: "failed",
          amount: 300,
          failure_code: "account_closed",
        },
      ]),
    );
    await expect(deps.recentPayouts(since)).resolves.toEqual([
      { id: "po_1", status: "paid", amount: 900, failureCode: null },
      {
        id: "po_2",
        status: "failed",
        amount: 300,
        failureCode: "account_closed",
      },
    ]);
    expect(stripe.payouts.list).toHaveBeenCalledWith({
      created: { gte: sinceSecs },
      limit: 100,
    });
  });
});
