import { describe, expect, it } from "vitest";
import { periodStart, summarizeSales, type SaleLike } from "./sales";

const now = new Date("2026-12-07T10:00:00Z");
const sale = (
  createdAt: string,
  amountCents = 1000,
  feeCents = 150,
  status: SaleLike["status"] = "paid",
): SaleLike => ({
  createdAt,
  amountCents,
  feeCents,
  status,
});

describe("periodStart", () => {
  it("30 días incluye hoy; 12 meses empieza el día 1", () => {
    expect(periodStart("30d", now).toISOString()).toBe(
      "2026-11-08T00:00:00.000Z",
    );
    expect(periodStart("12m", now).toISOString()).toBe(
      "2026-01-01T00:00:00.000Z",
    );
  });
});

describe("summarizeSales", () => {
  it("suma solo pedidos pagados y los reparte por día", () => {
    const s = summarizeSales(
      [
        sale("2026-12-07T09:00:00Z"),
        sale("2026-12-07T08:00:00Z", 500, 75),
        sale("2026-12-01T08:00:00Z", 2000, 300, "refunded"),
        sale("2026-12-02T08:00:00Z", 2000, 300, "pending"),
        sale("2026-10-01T08:00:00Z"),
      ],
      "30d",
      now,
    );
    expect(s.buckets).toHaveLength(30);
    expect(s.buckets.at(-1)).toMatchObject({
      key: "2026-12-07",
      label: "7 dic",
      netCents: 1275,
      count: 2,
    });
    expect(s).toMatchObject({
      grossCents: 1500,
      feeCents: 225,
      netCents: 1275,
      count: 2,
      refunded: 1,
    });
  });

  it("agrupa por mes en el periodo de 12 meses", () => {
    const s = summarizeSales(
      [sale("2026-01-15T00:00:00Z"), sale("2026-12-03T00:00:00Z")],
      "12m",
      now,
    );
    expect(s.buckets).toHaveLength(12);
    expect(s.buckets[0]).toMatchObject({
      key: "2026-01",
      label: "ene 26",
      count: 1,
    });
    expect(s.buckets[11]).toMatchObject({ key: "2026-12", count: 1 });
  });
});

describe("summarizeSales con IVA", () => {
  it("el neto del creador descuenta el IVA y la comisión", () => {
    const s = summarizeSales(
      [
        {
          createdAt: "2026-12-07T09:00:00Z",
          amountCents: 900,
          taxCents: 156,
          feeCents: 111,
          status: "paid",
        },
      ],
      "30d",
      now,
    );
    expect(s).toMatchObject({
      grossCents: 900,
      taxCents: 156,
      feeCents: 111,
      netCents: 633,
    });
  });
});

describe("summarizeSales en inglés", () => {
  it("usa los meses del idioma", () => {
    const s = summarizeSales(
      [],
      "12m",
      new Date("2026-01-15T10:00:00Z"),
      "en-GB",
    );
    expect(s.buckets.at(-1)?.label).toBe("Jan 26");
  });
});
