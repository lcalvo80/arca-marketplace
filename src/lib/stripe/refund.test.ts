import { describe, expect, it, vi } from "vitest";
import {
  runRefund,
  type RefundClient,
  type RefundOperation,
  type RefundStore,
} from "./refund";

const OP: RefundOperation = {
  id: "0b000000-0000-4000-a000-000000000001",
  orderId: "1b000000-0000-4000-a000-000000000001",
  paymentIntentId: "pi_1",
  amountCents: 900,
  creatorShareCents: null,
  refundId: null,
};
const SEND = { reason: "El artefacto no funciona", send: true };
const stripeError = (type: string) => Object.assign(new Error(type), { type });

type Item = { id: string; amount: number; metadata: Record<string, string> };

/** Stripe de mentira que recuerda lo que ya ha devuelto y recuperado. */
function fakeStripe(transfer: { amount: number; reversed?: number } | null) {
  const refunds: (Item & { status: string })[] = [];
  const reversals: Item[] = [];
  const reversed = () =>
    (transfer?.reversed ?? 0) + reversals.reduce((sum, r) => sum + r.amount, 0);
  const client = {
    refunds: {
      list: vi.fn(async () => ({ data: refunds })),
      create: vi.fn(async (params: Omit<Item, "id">) => {
        const refund = { ...params, id: "re_1", status: "succeeded" };
        refunds.push(refund);
        return refund;
      }),
    },
    paymentIntents: {
      retrieve: vi.fn(async () => ({
        latest_charge: { transfer: transfer ? "tr_1" : null },
      })),
    },
    transfers: {
      retrieve: vi.fn(async () => ({
        amount: transfer?.amount ?? 0,
        amount_reversed: reversed(),
      })),
      listReversals: vi.fn(async () => ({ data: reversals })),
      createReversal: vi.fn(
        async (...[, params]: [string, Omit<Item, "id">]) => {
          reversals.push({ ...params, id: "trr_1" });
          return { id: "trr_1" };
        },
      ),
    },
  };
  return { client, refunds, stripe: client as unknown as RefundClient };
}

function fakeStore() {
  return {
    sent: vi.fn(async () => {}),
    rejected: vi.fn(async () => {}),
    done: vi.fn(async () => {}),
    failed: vi.fn(async () => {}),
  } satisfies RefundStore;
}

describe("runRefund", () => {
  it("devuelve el pago y anota cada paso", async () => {
    const { client, stripe } = fakeStripe(null);
    const store = fakeStore();
    expect(await runRefund(stripe, store, OP, SEND)).toEqual({
      state: "done",
      recoveredCents: 0,
    });
    expect(client.refunds.create).toHaveBeenCalledWith(
      expect.objectContaining({
        payment_intent: "pi_1",
        amount: 900,
        metadata: expect.objectContaining({ operation_id: OP.id }),
      }),
      { idempotencyKey: `reembolso-${OP.id}` },
    );
    expect(store.sent).toHaveBeenCalledWith(OP.id, "re_1");
    expect(store.done).toHaveBeenCalledWith(OP.id, 0);
    expect(client.transfers.createReversal).not.toHaveBeenCalled();
  });

  it("recupera del creador lo que quede de la transferencia", async () => {
    const { client, stripe } = fakeStripe({ amount: 765, reversed: 132 });
    expect(await runRefund(stripe, fakeStore(), OP, SEND)).toEqual({
      state: "done",
      recoveredCents: 633,
    });
    expect(client.transfers.createReversal).toHaveBeenCalledWith(
      "tr_1",
      expect.objectContaining({ amount: 633 }),
      { idempotencyKey: `reembolso-transferencia-${OP.id}` },
    );
  });

  it("no recupera nada si la transferencia ya está devuelta", async () => {
    const { client, stripe } = fakeStripe({ amount: 765, reversed: 765 });
    expect(await runRefund(stripe, fakeStore(), OP, SEND)).toEqual({
      state: "done",
      recoveredCents: 0,
    });
    expect(client.transfers.createReversal).not.toHaveBeenCalled();
  });

  it("en una devolución parcial recupera solo la parte del creador", async () => {
    const { stripe } = fakeStripe({ amount: 765 });
    const op = { ...OP, amountCents: 300, creatorShareCents: 198 };
    expect(await runRefund(stripe, fakeStore(), op, SEND)).toEqual({
      state: "done",
      recoveredCents: 198,
    });
  });

  it("si falla al recuperar del creador, reintentar no devuelve otra vez (B-03)", async () => {
    const { client, stripe } = fakeStripe({ amount: 765 });
    const store = fakeStore();
    client.transfers.createReversal.mockRejectedValueOnce(
      stripeError("StripeConnectionError"),
    );
    const first = await runRefund(stripe, store, OP, SEND);
    expect(first.state).toBe("recovering");
    expect(store.failed).toHaveBeenCalledWith(OP.id);
    expect(store.rejected).not.toHaveBeenCalled();

    // Aunque no se hubiera guardado el id, la encuentra por sus metadatos.
    expect(await runRefund(stripe, store, OP, SEND)).toEqual({
      state: "done",
      recoveredCents: 765,
    });
    expect(client.refunds.create).toHaveBeenCalledTimes(1);
  });

  it("si se recuperó pero no se anotó, no se recupera dos veces", async () => {
    const { client, stripe } = fakeStripe({ amount: 765 });
    const store = fakeStore();
    store.done.mockRejectedValueOnce(new Error("sin base de datos"));
    expect((await runRefund(stripe, store, OP, SEND)).state).toBe("recovering");
    const again = await runRefund(
      stripe,
      store,
      { ...OP, refundId: "re_1" },
      SEND,
    );
    expect(again).toEqual({ state: "done", recoveredCents: 765 });
    expect(client.transfers.createReversal).toHaveBeenCalledTimes(1);
  });

  it("un «no» de Stripe permite volver a decidir", async () => {
    const { client, stripe } = fakeStripe(null);
    const store = fakeStore();
    client.refunds.create.mockRejectedValueOnce(
      stripeError("StripeInvalidRequestError"),
    );
    expect((await runRefund(stripe, store, OP, SEND)).state).toBe("rejected");
    expect(store.rejected).toHaveBeenCalledWith(OP.id);
  });

  it("un corte de red no se da por rechazado", async () => {
    const { client, stripe } = fakeStripe(null);
    const store = fakeStore();
    client.refunds.create.mockRejectedValueOnce(
      stripeError("StripeConnectionError"),
    );
    expect((await runRefund(stripe, store, OP, SEND)).state).toBe("unknown");
    expect(store.rejected).not.toHaveBeenCalled();
    expect(store.failed).toHaveBeenCalledWith(OP.id);
  });

  it("sin poder mirar en Stripe, no envía nada", async () => {
    const { client, stripe } = fakeStripe(null);
    client.refunds.list.mockRejectedValueOnce(new Error("sin red"));
    expect((await runRefund(stripe, fakeStore(), OP, SEND)).state).toBe(
      "unknown",
    );
    expect(client.refunds.create).not.toHaveBeenCalled();
  });

  it("una devolución fallida en Stripe cuenta como rechazada", async () => {
    const { refunds, stripe } = fakeStripe(null);
    refunds.push({
      id: "re_0",
      amount: 900,
      status: "failed",
      metadata: { operation_id: OP.id },
    });
    const store = fakeStore();
    expect((await runRefund(stripe, store, OP, SEND)).state).toBe("rejected");
    expect(store.rejected).toHaveBeenCalledWith(OP.id);
  });

  it("si no se puede guardar el envío, queda a medias y no se repite", async () => {
    const { client, stripe } = fakeStripe(null);
    const store = fakeStore();
    store.sent.mockRejectedValueOnce(new Error("sin base de datos"));
    expect((await runRefund(stripe, store, OP, SEND)).state).toBe("recovering");
    expect((await runRefund(stripe, store, OP, SEND)).state).toBe("done");
    expect(client.refunds.create).toHaveBeenCalledTimes(1);
  });

  it("la conciliación no envía dinero por su cuenta", async () => {
    const { client, stripe } = fakeStripe(null);
    expect(
      await runRefund(stripe, fakeStore(), OP, { reason: "", send: false }),
    ).toEqual({ state: "not_sent" });
    expect(client.refunds.create).not.toHaveBeenCalled();
  });
});
