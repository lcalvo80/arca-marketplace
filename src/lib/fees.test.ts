import { describe, expect, it } from "vitest";
import {
  creatorPayoutCents,
  formatBps,
  percentToBps,
  platformFeeCents,
} from "./fees";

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

describe("formatBps y percentToBps", () => {
  it("formatea puntos básicos como porcentaje", () => {
    expect(formatBps(1500)).toBe("15 %");
    expect(formatBps(1250)).toBe("12,5 %");
    expect(formatBps(0)).toBe("0 %");
  });

  it.each<[string, number | null | "invalid"]>([
    ["15", 1500],
    ["12,5", 1250],
    ["12.55", 1255],
    [" 7 % ", 700],
    ["100", 10_000],
    ["", null],
    ["101", "invalid"],
    ["-1", "invalid"],
    ["1.234", "invalid"],
    ["abc", "invalid"],
  ])("%j → %j", (input, out) => {
    expect(percentToBps(input)).toBe(out);
  });
});
