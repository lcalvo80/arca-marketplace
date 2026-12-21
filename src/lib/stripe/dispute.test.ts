import type Stripe from "stripe";
import { describe, expect, it, vi } from "vitest";
import { buildDisputeEvidence, type DisputeFacts } from "./dispute-evidence";

vi.mock("server-only", () => ({}));

const { saveDisputeEvidence } = await import("./dispute");

const facts: DisputeFacts = {
  dispute_id: "dp_123",
  order_id: "c0000000-0000-4000-a000-000000000001",
  amount_cents: 1200,
  currency: "EUR",
  paid_at: "2026-12-01T10:15:00.000Z",
  terms_version: "2026-11",
  refunds_version: "2026-11",
  consented_at: "2026-12-01T10:14:00.000Z",
  waiver_accepted_at: "2026-12-01T10:14:00.000Z",
  artifact_title: "Panel de ventas",
  artifact_slug: "panel-ventas",
  buyer_username: "ana_compra",
  buyer_email: "ana@example.com",
  downloads: [{ at: "2026-12-01T10:20:00.000Z", version: "1.0.0" }],
  refund_requests: [],
  refunded_cents: 0,
};

function fakeStripe() {
  const update = vi.fn().mockResolvedValue({});
  return { stripe: { disputes: { update } } as unknown as Stripe, update };
}

describe("saveDisputeEvidence (SUP-05)", () => {
  it("guarda las pruebas como borrador sin enviarlas al banco", async () => {
    const { stripe, update } = fakeStripe();
    await expect(
      saveDisputeEvidence(stripe, facts, "https://glivik.test", false),
    ).resolves.toEqual(facts);
    expect(update).toHaveBeenCalledWith("dp_123", {
      evidence: buildDisputeEvidence(facts, "https://glivik.test"),
      submit: false,
    });
  });

  it("las envía al banco solo con submit: true", async () => {
    const { stripe, update } = fakeStripe();
    await saveDisputeEvidence(stripe, facts, "https://glivik.test", true);
    expect(update.mock.calls[0][1]).toMatchObject({ submit: true });
  });

  it("no llama a Stripe si faltan los datos del pedido", async () => {
    const { stripe, update } = fakeStripe();
    await expect(
      saveDisputeEvidence(stripe, { dispute_id: "dp_1" }, "https://x", true),
    ).rejects.toThrow("Faltan los datos del pedido de la disputa");
    await expect(
      saveDisputeEvidence(stripe, null, "https://x", false),
    ).rejects.toThrow();
    expect(update).not.toHaveBeenCalled();
  });

  it("propaga el error de Stripe", async () => {
    const { stripe, update } = fakeStripe();
    update.mockRejectedValueOnce(new Error("Stripe caído"));
    await expect(
      saveDisputeEvidence(stripe, facts, "https://x", false),
    ).rejects.toThrow("Stripe caído");
  });
});
