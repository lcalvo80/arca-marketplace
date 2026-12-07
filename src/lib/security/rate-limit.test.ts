import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clientIp,
  memoryCounter,
  rateLimit,
  resetMemoryCounter,
  upstashCounter,
} from "./rate-limit";

const rule = { name: "prueba", limit: 3, windowSeconds: 60 };

describe("rateLimit en memoria", () => {
  beforeEach(() => resetMemoryCounter());

  it("deja pasar hasta el límite y bloquea después", async () => {
    let t = 1_000_000;
    const counter = memoryCounter(() => t);
    const results = [];
    for (let i = 0; i < 4; i++) {
      results.push((await rateLimit(rule, "1.2.3.4", { counter, now: t })).ok);
    }
    expect(results).toEqual([true, true, true, false]);
    // Otra IP no se ve afectada.
    expect((await rateLimit(rule, "5.6.7.8", { counter, now: t })).ok).toBe(
      true,
    );
    // En la ventana siguiente se vuelve a empezar.
    t += 60_000;
    expect((await rateLimit(rule, "1.2.3.4", { counter, now: t })).ok).toBe(
      true,
    );
  });

  it("dice cuántos segundos faltan para la ventana siguiente", async () => {
    const now = 120_000 + 15_000; // 15 s dentro de una ventana de 60 s
    const r = await rateLimit(rule, "x", { counter: async () => 99, now });
    expect(r).toEqual({ ok: false, retryAfterSeconds: 45 });
  });

  it("si el contador falla, deja pasar", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await rateLimit(rule, "x", {
      counter: async () => {
        throw new Error("caído");
      },
    });
    expect(r.ok).toBe(true);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("upstashCounter", () => {
  it("incrementa y pone caducidad en una sola llamada", async () => {
    const fetcher = vi.fn(async () =>
      Response.json([{ result: 2 }, { result: 0 }]),
    );
    const count = await upstashCounter(
      "https://redis.test/",
      "tok",
      fetcher as unknown as typeof fetch,
    )("clave", 60);
    expect(count).toBe(2);
    const [url, init] = fetcher.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://redis.test/pipeline");
    expect(init.headers).toMatchObject({ Authorization: "Bearer tok" });
    expect(JSON.parse(String(init.body))).toEqual([
      ["INCR", "clave"],
      ["EXPIRE", "clave", "60", "NX"],
    ]);
  });

  it("falla si Upstash responde con error", async () => {
    const fetcher = async () => new Response("no", { status: 500 });
    await expect(
      upstashCounter("https://r", "t", fetcher as typeof fetch)("k", 1),
    ).rejects.toThrow();
  });
});

describe("clientIp", () => {
  it("toma la primera IP de x-forwarded-for", () => {
    expect(
      clientIp(new Headers({ "x-forwarded-for": "9.9.9.9, 10.0.0.1" })),
    ).toBe("9.9.9.9");
    expect(clientIp(new Headers({ "x-real-ip": "8.8.8.8" }))).toBe("8.8.8.8");
    expect(clientIp(new Headers())).toBe("desconocida");
  });
});
