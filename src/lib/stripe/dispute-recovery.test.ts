import { describe, expect, it, vi } from "vitest";
import { recoverDisputeShare, type RecoveryClient } from "./dispute-recovery";

const INPUT = { paymentIntentId: "pi_1", disputeId: "dp_1", dueCents: 661 };

function fakeStripe({
  transfer = { amount: 661, amount_reversed: 0 },
  hasTransfer = true,
  reversals = [] as { amount: number; metadata: Record<string, string> }[],
} = {}) {
  const client = {
    paymentIntents: {
      retrieve: vi.fn(async () => ({
        latest_charge: { transfer: hasTransfer ? "tr_1" : null },
      })),
    },
    transfers: {
      retrieve: vi.fn(async () => transfer),
      listReversals: vi.fn(async () => ({ data: reversals })),
      createReversal: vi.fn(async () => ({ id: "trr_1" })),
    },
  };
  return client as typeof client & RecoveryClient;
}

describe("recoverDisputeShare (C25)", () => {
  it("revierte la parte del creador con una clave por disputa", async () => {
    const stripe = fakeStripe();
    await expect(recoverDisputeShare(stripe, INPUT)).resolves.toBe(661);
    expect(stripe.transfers.createReversal).toHaveBeenCalledWith(
      "tr_1",
      {
        amount: 661,
        metadata: { dispute_id: "dp_1", motivo: "disputa-perdida" },
      },
      { idempotencyKey: "disputa-dp_1" },
    );
  });

  it("no pasa de lo que queda por revertir (p. ej., tras una devolución)", async () => {
    const stripe = fakeStripe({
      transfer: { amount: 661, amount_reversed: 400 },
    });
    await expect(recoverDisputeShare(stripe, INPUT)).resolves.toBe(261);
  });

  it("si ya no queda nada, no revierte", async () => {
    const stripe = fakeStripe({
      transfer: { amount: 661, amount_reversed: 661 },
    });
    await expect(recoverDisputeShare(stripe, INPUT)).resolves.toBe(0);
    expect(stripe.transfers.createReversal).not.toHaveBeenCalled();
  });

  it("aviso repetido: no revierte otra vez, devuelve lo ya recuperado", async () => {
    const stripe = fakeStripe({
      reversals: [
        { amount: 100, metadata: { order_id: "x" } },
        { amount: 661, metadata: { dispute_id: "dp_1" } },
      ],
    });
    await expect(recoverDisputeShare(stripe, INPUT)).resolves.toBe(661);
    expect(stripe.transfers.createReversal).not.toHaveBeenCalled();
  });

  it("sin nada que recuperar o sin transferencia, no toca Stripe", async () => {
    const none = fakeStripe();
    await expect(
      recoverDisputeShare(none, { ...INPUT, dueCents: 0 }),
    ).resolves.toBe(0);
    expect(none.paymentIntents.retrieve).not.toHaveBeenCalled();
    const noTransfer = fakeStripe({ hasTransfer: false });
    await expect(recoverDisputeShare(noTransfer, INPUT)).resolves.toBe(0);
    expect(noTransfer.transfers.createReversal).not.toHaveBeenCalled();
  });
});
