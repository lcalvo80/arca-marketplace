import { describe, expect, it } from "vitest";
import {
  observabilityOrigins,
  posthogConfig,
  sentryDsn,
  sentryOrigin,
  urlWithoutQuery,
  vercelInsightsEnabled,
} from "./config";

describe("sentryDsn", () => {
  it("acepta un DSN válido y rechaza el resto", () => {
    const dsn = "https://abc123@o1.ingest.de.sentry.io/456";
    expect(sentryDsn(dsn)).toBe(dsn);
    expect(sentryDsn("")).toBeNull();
    expect(sentryDsn(undefined)).toBeNull();
    expect(sentryDsn("http://abc@o1.ingest.sentry.io/1")).toBeNull();
    expect(sentryDsn("no es un dsn")).toBeNull();
    expect(sentryOrigin(dsn)).toBe("https://o1.ingest.de.sentry.io");
  });
});

describe("posthogConfig", () => {
  it("usa la región de la UE por defecto", () => {
    expect(posthogConfig("phc_abc", undefined)).toEqual({
      key: "phc_abc",
      host: "https://eu.i.posthog.com",
      assetsHost: "https://eu-assets.i.posthog.com",
    });
  });

  it("sin clave válida o con un host desconocido, queda apagado", () => {
    expect(posthogConfig(undefined, undefined)).toBeNull();
    expect(posthogConfig("clave", undefined)).toBeNull();
    expect(posthogConfig("phc_abc", "https://evil.example.com")).toBeNull();
  });
});

describe("observabilityOrigins", () => {
  it("sin claves no abre la CSP a nadie", () => {
    expect(observabilityOrigins({})).toEqual({ connect: [], script: [] });
  });

  it("con las dos claves, permite sus servidores", () => {
    expect(
      observabilityOrigins({
        sentryDsn: "https://k@o1.ingest.de.sentry.io/2",
        posthogKey: "phc_x",
        posthogHost: "https://eu.i.posthog.com/",
      }),
    ).toEqual({
      connect: [
        "https://o1.ingest.de.sentry.io",
        "https://eu.i.posthog.com",
        "https://eu-assets.i.posthog.com",
      ],
      script: ["https://eu-assets.i.posthog.com"],
    });
  });
});

describe("Vercel Analytics y Speed Insights (C8)", () => {
  it("solo se encienden con el interruptor a 1", () => {
    expect(vercelInsightsEnabled("1")).toBe(true);
    expect(vercelInsightsEnabled(undefined)).toBe(false);
    expect(vercelInsightsEnabled("")).toBe(false);
    expect(vercelInsightsEnabled("true")).toBe(false);
  });

  it("envían la dirección sin parámetros ni ancla", () => {
    expect(
      urlWithoutQuery(
        "https://glivik.com/es/auth/confirm?token_hash=abc&type=email#x",
      ),
    ).toBe("https://glivik.com/es/auth/confirm");
    expect(urlWithoutQuery("https://glivik.com/es/catalogo")).toBe(
      "https://glivik.com/es/catalogo",
    );
    expect(urlWithoutQuery("/es/pedido?session_id=cs_test")).toBe("/es/pedido");
  });
});
