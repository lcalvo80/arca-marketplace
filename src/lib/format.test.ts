import { describe, expect, it } from "vitest";
import {
  formatPrice,
  formatRating,
  formatSignedPrice,
  starFills,
} from "./format";

// Intl usa espacios especiales (NBSP); los normalizamos para comparar.
const clean = (s: string) => s.replace(/\s/g, " ");

describe("formatPrice", () => {
  it("0 céntimos es Gratis", () => {
    expect(formatPrice(0)).toBe("Gratis");
    expect(formatPrice(0, "USD", "en-US", "Free")).toBe("Free");
  });

  it("euros sin decimales cuando el precio es redondo", () => {
    expect(clean(formatPrice(4900))).toBe("49 €");
  });

  it("euros con decimales cuando hay céntimos", () => {
    expect(clean(formatPrice(1299))).toBe("12,99 €");
  });

  it("dólares en formato inglés", () => {
    expect(formatPrice(1999, "USD", "en-US")).toBe("$19.99");
  });

  it("rechaza importes no válidos", () => {
    expect(() => formatPrice(-1)).toThrow(RangeError);
    expect(() => formatPrice(1.5)).toThrow(RangeError);
  });
});

describe("starFills", () => {
  it("redondea a medias estrellas", () => {
    expect(starFills(3.7)).toEqual([1, 1, 1, 0.5, 0]);
    expect(starFills(4.8)).toEqual([1, 1, 1, 1, 1]);
  });

  it("limita a 0–5 y tolera valores no numéricos", () => {
    expect(starFills(9)).toEqual([1, 1, 1, 1, 1]);
    expect(starFills(-2)).toEqual([0, 0, 0, 0, 0]);
    expect(starFills(Number.NaN)).toEqual([0, 0, 0, 0, 0]);
  });
});

describe("formatRating", () => {
  it("un decimal con coma en español", () => {
    expect(formatRating(4.25)).toBe("4,3");
    expect(formatRating(4, "en-US")).toBe("4.0");
  });
});

describe("formatSignedPrice (PAY-04)", () => {
  it("muestra el signo de los saldos negativos", () => {
    expect(formatSignedPrice(-661)).toMatch(/^−6,61\s€$/);
    expect(formatSignedPrice(1200)).toMatch(/^12\s€$/);
    expect(formatSignedPrice(0)).toMatch(/^0\s€$/);
  });
  it("rechaza importes que no son enteros", () => {
    expect(() => formatSignedPrice(1.5)).toThrow(RangeError);
  });
});
