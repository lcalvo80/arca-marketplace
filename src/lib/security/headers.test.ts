import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./headers";

function directive(csp: string, name: string): string[] {
  const part = csp.split("; ").find((d) => d.startsWith(`${name} `));
  return part ? part.split(" ").slice(1) : [];
}

describe("contentSecurityPolicy", () => {
  const csp = contentSecurityPolicy({
    supabaseUrl: "https://abc.supabase.co/",
  });

  it("solo deja cargar código de la propia web", () => {
    expect(directive(csp, "default-src")).toEqual(["'self'"]);
    expect(directive(csp, "script-src")).not.toContain("'unsafe-eval'");
    expect(directive(csp, "object-src")).toEqual(["'none'"]);
    expect(directive(csp, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(csp, "frame-src")).toEqual(["'self'"]);
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("permite subir a Supabase y pagar en Stripe", () => {
    expect(directive(csp, "connect-src")).toContain("https://abc.supabase.co");
    expect(directive(csp, "form-action")).toContain(
      "https://checkout.stripe.com",
    );
  });

  it("sin Supabase o con una URL rota no añade orígenes", () => {
    const none = contentSecurityPolicy({ supabaseUrl: "no es url" });
    expect(directive(none, "connect-src")).toEqual(["'self'"]);
  });

  it("en desarrollo permite eval; en previews, la barra de Vercel", () => {
    expect(
      directive(contentSecurityPolicy({ dev: true }), "script-src"),
    ).toContain("'unsafe-eval'");
    expect(
      directive(contentSecurityPolicy({ vercelEnv: "preview" }), "frame-src"),
    ).toContain("https://vercel.live");
    expect(
      directive(
        contentSecurityPolicy({ vercelEnv: "production" }),
        "frame-src",
      ),
    ).not.toContain("https://vercel.live");
  });
});

describe("CSP con servicios externos", () => {
  it("añade los orígenes de Sentry y PostHog solo si se pasan", () => {
    const csp = contentSecurityPolicy({
      extra: {
        connect: ["https://o1.ingest.de.sentry.io"],
        script: ["https://eu-assets.i.posthog.com"],
      },
    });
    expect(directive(csp, "connect-src")).toContain(
      "https://o1.ingest.de.sentry.io",
    );
    expect(directive(csp, "script-src")).toContain(
      "https://eu-assets.i.posthog.com",
    );
  });
});

describe("securityHeaders", () => {
  it("incluye las cabeceras de la lista de producción", () => {
    const keys = securityHeaders({}).map((h) => h.key);
    for (const key of [
      "Content-Security-Policy",
      "Strict-Transport-Security",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "X-Content-Type-Options",
    ]) {
      expect(keys).toContain(key);
    }
  });
});
