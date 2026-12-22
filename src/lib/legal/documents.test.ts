import { describe, expect, it } from "vitest";
import { getLegalDoc, legalVersion } from "./documents";

describe("legalVersion (ORD-01)", () => {
  it("une el documento y la fecha de su versión", () => {
    expect(legalVersion("terminos")).toBe(
      `terminos@${getLegalDoc("terminos")?.updated}`,
    );
    expect(legalVersion("reembolsos")).toMatch(
      /^reembolsos@\d{4}-\d{2}-\d{2}$/,
    );
  });

  it("cabe en la columna del pedido (40 caracteres)", () => {
    expect(legalVersion("reembolsos").length).toBeLessThanOrEqual(40);
  });
});

describe("política de privacidad", () => {
  it("explica que las pruebas de una disputa van a Stripe y al banco (S7)", () => {
    const body = getLegalDoc("privacidad")?.body ?? "";
    expect(body).toContain("Disputas de pago");
    expect(body).toMatch(/registro de tus descargas/);
    expect(body).toMatch(/Stripe entrega las pruebas al banco/);
  });
});

describe("política de cookies", () => {
  it("nombra las cookies que usa la web de verdad", () => {
    const body = getLegalDoc("cookies")?.body ?? "";
    expect(body).toContain("`glivik_consent`");
    expect(body).toContain("`glivik_locale`");
    expect(body).not.toMatch(/arca_/);
  });

  it("explica Vercel Analytics y Speed Insights con consentimiento (C8)", () => {
    const body = getLegalDoc("cookies")?.body ?? "";
    expect(body).toContain("Vercel Analytics y Speed Insights");
    expect(body).toMatch(/si no aceptas, no se cargan/);
  });
});
