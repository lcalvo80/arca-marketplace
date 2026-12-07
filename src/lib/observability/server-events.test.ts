import { afterEach, describe, expect, it, vi } from "vitest";
import { EVENTS } from "./events";
import { SERVER_DISTINCT_ID, trackServer } from "./server-events";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("trackServer", () => {
  it("sin clave no envía nada", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    const fetcher = vi.fn();
    await trackServer(EVENTS.purchaseCompleted, {}, fetcher);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("envía un evento anónimo a la región configurada", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_prueba");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://eu.i.posthog.com");
    const fetcher = vi.fn(async () => new Response("{}"));
    await trackServer(
      EVENTS.purchaseCompleted,
      { amount_cents: 900 },
      fetcher as unknown as typeof fetch,
    );
    const [url, init] = fetcher.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://eu.i.posthog.com/i/v0/e/");
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({
      api_key: "phc_prueba",
      event: "purchase_completed",
      distinct_id: SERVER_DISTINCT_ID,
      properties: { amount_cents: 900, $process_person_profile: false },
    });
  });

  it("si PostHog falla, no lanza", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_prueba");
    const fetcher = vi.fn(async () => {
      throw new Error("red caída");
    });
    await expect(
      trackServer(
        EVENTS.checkoutStarted,
        {},
        fetcher as unknown as typeof fetch,
      ),
    ).resolves.toBeUndefined();
  });
});
