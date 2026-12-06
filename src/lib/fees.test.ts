import { describe, expect, it } from "vitest";
import { creatorPayoutCents, platformFeeCents } from "./fees";

describe("platformFeeCents", () => {
  it("aplica el 15 % por defecto", () => {
    expect(platformFeeCents(1000, 1500)).toBe(150);
  });

  it("redondea hacia abajo a favor del creador", () => {
    expect(platformFeeCents(999, 1500)).toBe(149);
  });

  it("permite comisión 0 (creadores fundadores)", () => {
    expect(platformFeeCents(4900, 0)).toBe(0);
  });

  it("rechaza importes no enteros o negativos", () => {
    expect(() => platformFeeCents(10.5, 1500)).toThrow(RangeError);
    expect(() => platformFeeCents(-1, 1500)).toThrow(RangeError);
  });

  it("rechaza comisiones fuera de rango", () => {
    expect(() => platformFeeCents(1000, -1)).toThrow(RangeError);
    expect(() => platformFeeCents(1000, 10_001)).toThrow(RangeError);
  });
});

describe("creatorPayoutCents", () => {
  it("la comisión y el pago al creador suman el total", () => {
    for (const amount of [0, 1, 99, 4900, 123457]) {
      expect(
        creatorPayoutCents(amount, 1500) + platformFeeCents(amount, 1500),
      ).toBe(amount);
    }
  });
});
