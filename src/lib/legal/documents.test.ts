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
