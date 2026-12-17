import { afterEach, describe, expect, it, vi } from "vitest";

const posthog = {
  __loaded: true,
  has_opted_out_capturing: vi.fn(() => false),
  capture: vi.fn(),
};
vi.mock("posthog-js", () => ({ default: posthog }));

let config: object | null = { key: "phc_x" };
vi.mock("./config", () => ({ posthogConfig: () => config }));

async function load() {
  vi.resetModules();
  return (await import("./track")).track;
}

/** El envío espera a que se cargue PostHog: deja correr esa promesa. */
const settle = () => new Promise((r) => setTimeout(r, 0));

describe("track (eventos del navegador)", () => {
  afterEach(() => {
    posthog.capture.mockClear();
    posthog.__loaded = true;
    posthog.has_opted_out_capturing.mockReturnValue(false);
    config = { key: "phc_x" };
  });

  it("envía el evento cuando PostHog está cargado y aceptado", async () => {
    const track = await load();
    track("waitlist_joined", { source: "home" });
    await settle();
    expect(posthog.capture).toHaveBeenCalledWith("waitlist_joined", {
      source: "home",
    });
  });

  it("no envía nada sin clave de PostHog", async () => {
    config = null;
    const track = await load();
    track("share_clicked");
    await settle();
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it("no envía nada si no se aceptaron las cookies o no se cargó", async () => {
    const track = await load();
    posthog.has_opted_out_capturing.mockReturnValue(true);
    track("share_clicked");
    await settle();
    posthog.has_opted_out_capturing.mockReturnValue(false);
    posthog.__loaded = false;
    track("share_clicked");
    await settle();
    expect(posthog.capture).not.toHaveBeenCalled();
  });
});
