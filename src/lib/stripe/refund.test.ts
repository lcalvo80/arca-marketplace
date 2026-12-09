import { describe, expect, it, vi } from "vitest";
import { refundOrder, type RefundClient } from "./refund";

const INPUT = {
  orderId: "1b000000-0000-4000-a000-000000000001",
  paymentIntentId: "pi_1",
  amountCents: 900,
  reason: "El artefacto no funciona",
};

function fakeStripe({
  transfer,
}: {
  transfer: { amount: number; amount_reversed: number } | null;
}) {
  const client = {
    refunds: { create: vi.fn(async () => ({ id: "re_1" })) },
    paymentIntents: {
      retrieve: vi.fn(async () => ({
        latest_charge: { transfer: transfer ? "tr_1" : null },
      })),
    },
    transfers: {
      retrieve: vi.fn(async () => ({ id: "tr_1", ...transfer })),
      createReversal: vi.fn(async () => ({ id: "trr_1" })),
    },
  };
  return { client, stripe: client as unknown as RefundClient };
}

describe("refundOrder", () => {
  it("devuelve el pago completo con clave de idempotencia", async () => {
    const { client, stripe } = fakeStripe({ transfer: null });
    const result = await refundOrder(stripe, INPUT);
    expect(result).toEqual({ refundId: "re_1", reversedCents: 0 });
    expect(client.refunds.create).toHaveBeenCalledWith(
      expect.objectContaining({ payment_intent: "pi_1", amount: 900 }),
      { idempotencyKey: `reembolso-${INPUT.orderId}` },
    );
    expect(client.transfers.createReversal).not.toHaveBeenCalled();
  });

  it("recupera del creador lo que quede de la transferencia", async () => {
    const { client, stripe } = fakeStripe({
      transfer: { amount: 765, amount_reversed: 132 },
    });
    const result = await refundOrder(stripe, INPUT);
    expect(result.reversedCents).toBe(633);
    expect(client.transfers.createReversal).toHaveBeenCalledWith(
      "tr_1",
      expect.objectContaining({ amount: 633 }),
      { idempotencyKey: `reembolso-transferencia-${INPUT.orderId}` },
    );
  });

  it("no revierte si la transferencia ya está devuelta", async () => {
    const { client, stripe } = fakeStripe({
      transfer: { amount: 765, amount_reversed: 765 },
    });
    expect((await refundOrder(stripe, INPUT)).reversedCents).toBe(0);
    expect(client.transfers.createReversal).not.toHaveBeenCalled();
  });

  it("en una devolución parcial recupera solo la parte del creador", async () => {
    const { client, stripe } = fakeStripe({
      transfer: { amount: 765, amount_reversed: 0 },
    });
    const result = await refundOrder(stripe, {
      ...INPUT,
      amountCents: 300,
      key: "sol-1",
      reverseCapCents: 198,
    });
    expect(result.reversedCents).toBe(198);
    expect(client.refunds.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 300 }),
      { idempotencyKey: "reembolso-sol-1" },
    );
    expect(client.transfers.createReversal).toHaveBeenCalledWith(
      "tr_1",
      expect.objectContaining({ amount: 198 }),
      { idempotencyKey: "reembolso-transferencia-sol-1" },
    );
  });
});
