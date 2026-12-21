import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const headerList = new Headers();
vi.mock("next/headers", () => ({ headers: async () => headerList }));

const rateLimit = vi.fn();
vi.mock("./rate-limit", async (original) => ({
  ...(await original<typeof import("./rate-limit")>()),
  rateLimit: (...args: unknown[]) => rateLimit(...args),
}));

const { limitByIp, limitByUser } = await import("./limit");
const { clientIp } = await import("./rate-limit");

const rule = { name: "prueba", limit: 3, windowSeconds: 60 } as const;

describe("limitByIp y limitByUser", () => {
  beforeEach(() => {
    rateLimit.mockReset();
    headerList.set("x-forwarded-for", "203.0.113.7");
  });

  it("limita por la IP del visitante, la misma que calcula clientIp", async () => {
    rateLimit.mockResolvedValue({ ok: true });
    await expect(limitByIp(rule)).resolves.toBe(true);
    expect(rateLimit).toHaveBeenCalledWith(rule, "203.0.113.7");
    expect(clientIp(headerList)).toBe("203.0.113.7");
  });

  it("devuelve false cuando se pasa del límite", async () => {
    rateLimit.mockResolvedValue({ ok: false });
    await expect(limitByIp(rule)).resolves.toBe(false);
  });

  it("limita por usuario con su id", async () => {
    rateLimit.mockResolvedValue({ ok: true });
    await expect(limitByUser(rule, "u1")).resolves.toBe(true);
    expect(rateLimit).toHaveBeenCalledWith(rule, "u1");
    rateLimit.mockResolvedValue({ ok: false });
    await expect(limitByUser(rule, "u1")).resolves.toBe(false);
  });
});
