import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const single = vi.fn();
const rpc = vi.fn(() => ({ single }));
let client: { rpc: typeof rpc } | null = { rpc };
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => client }));

const { createCheckoutQuote } = await import("./quote");

const row = {
  quote_id: "q1",
  amount_cents: 1500,
  currency: "EUR",
  license: "personal",
  version: "1.2.0",
  expires_at: "2026-12-17T10:15:00Z",
  open_order_id: null,
};

describe("createCheckoutQuote (ORD-02)", () => {
  beforeEach(() => {
    client = { rpc };
    rpc.mockClear();
    single.mockReset();
  });

  it("pide la cotización al servidor y la pasa a camelCase", async () => {
    single.mockResolvedValue({ data: row, error: null });
    await expect(createCheckoutQuote("u1", "a1")).resolves.toEqual({
      quoteId: "q1",
      amountCents: 1500,
      currency: "EUR",
      license: "personal",
      version: "1.2.0",
      expiresAt: "2026-12-17T10:15:00Z",
      openOrderId: null,
    });
    expect(rpc).toHaveBeenCalledWith("create_checkout_quote", {
      buyer: "u1",
      target: "a1",
    });
  });

  it("mantiene el pago ya abierto para continuarlo", async () => {
    single.mockResolvedValue({
      data: { ...row, open_order_id: "o9" },
      error: null,
    });
    expect((await createCheckoutQuote("u1", "a1"))?.openOrderId).toBe("o9");
  });

  it("devuelve null si no se puede comprar o la base falla", async () => {
    single.mockResolvedValue({ data: null, error: { message: "no" } });
    await expect(createCheckoutQuote("u1", "a1")).resolves.toBeNull();
    single.mockResolvedValue({ data: null, error: null });
    await expect(createCheckoutQuote("u1", "a1")).resolves.toBeNull();
  });

  it("devuelve null sin clave de servidor", async () => {
    client = null;
    await expect(createCheckoutQuote("u1", "a1")).resolves.toBeNull();
    expect(rpc).not.toHaveBeenCalled();
  });
});
