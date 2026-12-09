import { describe, expect, it, vi } from "vitest";
import {
  comparePayments,
  payoutFindings,
  runReconciliation,
  type Finding,
  type LedgerOrder,
  type ReconcileDeps,
  type StripePayment,
} from "./reconcile";

const NOW = new Date("2026-12-20T05:13:00Z");
const OLD = Math.floor(Date.parse("2026-12-18T10:00:00Z") / 1000);

function payment(over: Partial<StripePayment> = {}): StripePayment {
  return {
    paymentIntentId: "pi_1",
    created: OLD,
    succeeded: true,
    amount: 900,
    currency: "eur",
    refunded: 0,
    transferNet: 596,
    disputeIds: [],
    orderId: "o1",
    ...over,
  };
}

function order(over: Partial<LedgerOrder> = {}): LedgerOrder {
  return {
    orderId: "o1",
    paymentIntentId: "pi_1",
    status: "paid",
    amountCents: 900,
    currency: "EUR",
    refundedCents: 0,
    statusChangedAt: "2026-12-18T10:00:05Z",
    ledgerSaleCents: 900,
    ledgerRefundCents: 0,
    ledgerTransferCents: 596,
    ledgerDisputes: [],
    ...over,
  };
}

function compare(p: StripePayment | null, o: LedgerOrder | null) {
  return comparePayments(
    ["pi_1"],
    new Map(p ? [["pi_1", p]] : []),
    new Map(o ? [["pi_1", o]] : []),
    NOW,
  );
}

const kinds = (findings: Finding[]) => findings.map((f) => f.kind);

describe("comparar pagos (PAY-05)", () => {
  it("un pago que cuadra no da incidencias", () => {
    expect(compare(payment(), order())).toEqual([]);
  });

  it("aviso de Stripe perdido: cobrado en Stripe y pedido sin confirmar", () => {
    const findings = compare(
      payment(),
      order({ status: "pending", ledgerSaleCents: 0, ledgerTransferCents: 0 }),
    );
    expect(kinds(findings)).toEqual(["unconfirmed_payment"]);
    expect(findings[0]).toMatchObject({
      key: "unconfirmed_payment:pi_1",
      young: false,
    });
  });

  it("comisión distinta: lo transferido al creador no cuadra con el libro", () => {
    const findings = compare(payment({ transferNet: 720 }), order());
    expect(kinds(findings)).toEqual(["transfer_mismatch"]);
    expect(findings[0]).toMatchObject({ expected: 720, actual: 596 });
  });

  it("importe, moneda y asiento de venta", () => {
    expect(
      kinds(
        compare(
          payment({ amount: 1000, currency: "usd", transferNet: null }),
          order(),
        ),
      ),
    ).toEqual(["amount_mismatch", "currency_mismatch", "missing_sale"]);
  });

  it("devolución que no está en el pedido o en el libro", () => {
    expect(kinds(compare(payment({ refunded: 300 }), order()))).toEqual([
      "refund_mismatch",
    ]);
    expect(
      kinds(
        compare(
          payment({ refunded: 300 }),
          order({ refundedCents: 300, ledgerRefundCents: 0 }),
        ),
      ),
    ).toEqual(["refund_mismatch"]);
    expect(
      compare(
        payment({ refunded: 300 }),
        order({ refundedCents: 300, ledgerRefundCents: 300 }),
      ),
    ).toEqual([]);
  });

  it("disputa de Stripe que no está en el libro, una incidencia por disputa", () => {
    const findings = compare(
      payment({ disputeIds: ["dp_1", "dp_2"] }),
      order({ ledgerDisputes: ["dp_1"] }),
    );
    expect(findings.map((f) => f.key)).toEqual(["missing_dispute:pi_1:dp_2"]);
  });

  it("cobro sin pedido y pedido sin cobro", () => {
    const charge = compare(payment(), null);
    expect(kinds(charge)).toEqual(["charge_without_order"]);
    // El pedido de los metadatos puede no existir: no se enlaza.
    expect(charge[0].order_id).toBeUndefined();
    expect(kinds(compare(null, order()))).toEqual(["order_without_charge"]);
    expect(
      kinds(compare(payment({ succeeded: false }), order({ status: "paid" }))),
    ).toEqual(["order_without_charge"]);
  });

  it("lo reciente queda en espera; lo pendiente de pagar no es incidencia", () => {
    const recent = Math.floor(Date.parse("2026-12-20T04:00:00Z") / 1000);
    expect(compare(payment({ created: recent }), null)[0].young).toBe(true);
    expect(
      compare(payment({ succeeded: false }), order({ status: "pending" })),
    ).toEqual([]);
  });

  it("transferencias a tu banco fallidas", () => {
    expect(
      payoutFindings([
        { id: "po_1", status: "paid", amount: 100 },
        { id: "po_2", status: "failed", amount: 200, failureCode: "x" },
      ]).map((f) => f.key),
    ).toEqual(["payout_failed:po_2"]);
  });
});

function deps(over: Partial<ReconcileDeps> = {}): ReconcileDeps {
  return {
    start: vi.fn(async () => "run1"),
    stuckOrders: vi.fn(async () => []),
    sessionState: vi.fn(async () => ({ state: "open" as const })),
    confirmFromSession: vi.fn(async () => ({ paymentIntentId: "pi_1" })),
    expireOrder: vi.fn(async () => {}),
    recentPayments: vi.fn(async () => []),
    paymentsByRef: vi.fn(async () => []),
    extraRefs: vi.fn(async () => []),
    orders: vi.fn(async () => []),
    recentPayouts: vi.fn(async () => []),
    finish: vi.fn(async () => 0),
    ...over,
  };
}

describe("ejecución diaria", () => {
  it("recupera un pago cuyo aviso se perdió y deja constancia resuelta", async () => {
    const d = deps({
      stuckOrders: vi.fn(async () => [
        { id: "o1", status: "pending", sessionId: "cs_1" },
      ]),
      sessionState: vi.fn(async () => ({ state: "paid" as const })),
      recentPayments: vi.fn(async () => [payment()]),
      orders: vi.fn(async () => [order()]),
    });
    const result = await runReconciliation(d, NOW);
    expect(d.confirmFromSession).toHaveBeenCalledWith("cs_1");
    expect(result).toMatchObject({ recovered: 1, found: 1, failures: [] });
    const { findings, checked } = vi.mocked(d.finish).mock.calls[0][0];
    expect(findings).toEqual([
      expect.objectContaining({
        kind: "missed_webhook",
        order_id: "o1",
        resolution: expect.any(String),
      }),
    ]);
    // Tras recuperar, el pago cuadra: se revisa y no queda incidencia abierta.
    expect(checked).toEqual(["pi_1"]);
  });

  it("caduca pedidos cuya sesión caducó o que nunca abrieron el pago", async () => {
    const d = deps({
      stuckOrders: vi.fn(async () => [
        { id: "o1", status: "pending", sessionId: "cs_1" },
        { id: "o2", status: "pending", sessionId: null },
        { id: "o3", status: "processing", sessionId: "cs_3" },
      ]),
      sessionState: vi.fn(async (id: string) =>
        id === "cs_1"
          ? { state: "expired" as const }
          : { state: "open" as const },
      ),
    });
    const result = await runReconciliation(d, NOW);
    expect(vi.mocked(d.expireOrder).mock.calls.map((c) => c[0])).toEqual([
      "o1",
      "o2",
    ]);
    expect(result.recovered).toBe(2);
  });

  it("un evento duplicado (dos cargos del mismo pago) no duplica nada", async () => {
    const d = deps({
      recentPayments: vi.fn(async () => [
        payment({ succeeded: false }),
        payment(),
        payment(),
      ]),
      extraRefs: vi.fn(async () => ["pi_1"]),
      orders: vi.fn(async () => [order()]),
    });
    const result = await runReconciliation(d, NOW);
    expect(d.paymentsByRef).toHaveBeenCalledWith([]);
    expect(vi.mocked(d.orders).mock.calls[0][0]).toEqual(["pi_1"]);
    expect(result).toMatchObject({ checked: 1, found: 0 });
  });

  it("revisa uno a uno los pagos cobrados en la base o con incidencia abierta", async () => {
    const d = deps({
      extraRefs: vi.fn(async () => ["pi_9"]),
      paymentsByRef: vi.fn(async () => []),
      orders: vi.fn(async () => [
        order({ paymentIntentId: "pi_9", orderId: "o9" }),
      ]),
    });
    await runReconciliation(d, NOW);
    expect(d.paymentsByRef).toHaveBeenCalledWith(["pi_9"]);
    const { findings, checked } = vi.mocked(d.finish).mock.calls[0][0];
    expect(kinds(findings)).toEqual(["order_without_charge"]);
    expect(checked).toEqual(["pi_9"]);
  });

  it("si Stripe falla, no da nada por resuelto y deja el fallo registrado", async () => {
    const d = deps({
      recentPayments: vi.fn(async () => {
        throw new Error("Stripe caído");
      }),
      stuckOrders: vi.fn(async () => [
        { id: "o1", status: "pending", sessionId: "cs_1" },
      ]),
      sessionState: vi.fn(async () => {
        throw new Error("timeout");
      }),
    });
    const result = await runReconciliation(d, NOW);
    const call = vi.mocked(d.finish).mock.calls[0][0];
    expect(call.checked).toEqual([]);
    expect(call.failure).toContain("Stripe caído");
    expect(result.failures).toHaveLength(2);
  });
});
