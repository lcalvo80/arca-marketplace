import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { reportError } from "@/lib/observability/report";
import type { AdminClient } from "@/lib/supabase/admin";
import { finishRefunds, sendRefund } from "./refund-deps";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/observability/report", () => ({ reportError: vi.fn() }));
beforeEach(() => vi.clearAllMocks());

const ROW = {
  id: "op-1",
  order_id: "ped-1",
  request_id: "sol-1",
  amount_cents: 300,
  creator_share_cents: 198,
  status: "sending" as const,
  stripe_refund_id: null as string | null,
  payment_intent: "pi_1",
};
const INPUT = {
  orderId: "ped-1",
  requestId: "sol-1",
  paymentIntentId: "pi_1",
  amountCents: 300,
  creatorShareCents: 198,
  reason: "motivo",
};

type Reply = { data?: unknown; error?: { message: string } | null };

function fakeDb(replies: Record<string, Reply> = {}) {
  const rpc = vi.fn(async (name: string, args?: unknown) => {
    void args;
    return { data: null, error: null, ...replies[name] };
  });
  return { rpc, db: { rpc } as unknown as AdminClient };
}

function fakeStripe(existing: { id: string }[] = []) {
  const create = vi.fn(async () => ({ id: "re_1", status: "succeeded" }));
  const stripe = {
    refunds: {
      create,
      list: async () => ({
        data: existing.map((r) => ({
          ...r,
          status: "succeeded",
          metadata: { operation_id: ROW.id },
        })),
      }),
    },
    paymentIntents: {
      retrieve: async () => ({ latest_charge: { transfer: null } }),
    },
  } as unknown as Stripe;
  return { create, stripe };
}

describe("sendRefund", () => {
  it("guarda la operación antes de llamar a Stripe y la cierra al acabar", async () => {
    const { rpc, db } = fakeDb({ refund_operation_open: { data: ROW } });
    const { create, stripe } = fakeStripe();
    expect((await sendRefund(db, stripe, INPUT)).state).toBe("done");
    expect(rpc.mock.calls.map(([name]) => name)).toEqual([
      "refund_operation_open",
      "refund_operation_sent",
      "refund_operation_done",
    ]);
    expect(rpc.mock.invocationCallOrder[0]).toBeLessThan(
      create.mock.invocationCallOrder[0],
    );
  });

  it("si no se puede guardar, no se devuelve nada", async () => {
    const { db } = fakeDb({
      refund_operation_open: { error: { message: "sin conexión" } },
    });
    const { create, stripe } = fakeStripe();
    await expect(sendRefund(db, stripe, INPUT)).rejects.toThrow("sin conexión");
    expect(create).not.toHaveBeenCalled();
  });

  it("sigue una operación que ya estaba devuelta sin volver a pagar", async () => {
    const { db } = fakeDb({
      refund_operation_open: { data: { ...ROW, stripe_refund_id: "re_9" } },
    });
    const { create, stripe } = fakeStripe();
    expect((await sendRefund(db, stripe, INPUT)).state).toBe("done");
    expect(create).not.toHaveBeenCalled();
  });
});

describe("finishRefunds", () => {
  it("termina lo que ya está en Stripe", async () => {
    const { rpc, db } = fakeDb({ refund_operations_open: { data: [ROW] } });
    const { create, stripe } = fakeStripe([{ id: "re_1" }]);
    expect(await finishRefunds(db, stripe)).toEqual({
      finished: 1,
      pending: 0,
    });
    expect(create).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("refund_operation_sent", {
      target: ROW.id,
      refund: "re_1",
    });
  });

  it("no envía dinero: avisa y la deja pendiente", async () => {
    const { db } = fakeDb({ refund_operations_open: { data: [ROW] } });
    const { create, stripe } = fakeStripe();
    expect(await finishRefunds(db, stripe)).toEqual({
      finished: 0,
      pending: 1,
    });
    expect(create).not.toHaveBeenCalled();
    expect(reportError).toHaveBeenCalledWith(
      expect.any(Error),
      "stripe-refund",
      { order_id: ROW.order_id },
    );
  });
});
