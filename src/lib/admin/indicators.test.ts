import { describe, expect, it } from "vitest";
import {
  financeCsv,
  isSmallSample,
  ratio,
  SMALL_SAMPLE,
  type FinanceKpi,
} from "./indicators";

const row: FinanceKpi = {
  month: "2026-12-01",
  gross_cents: 2420,
  refunded_cents: 1210,
  lost_disputes_cents: 0,
  net_cents: 1210,
  vat_cents: 210,
  fee_cents: 150,
  sales: 2,
  refunded_orders: 1,
  disputes: 0,
  checkouts: 5,
  checkouts_paid: 2,
  period_closed: false,
};

describe("ratio", () => {
  it("enseña siempre de cuántos casos sale", () => {
    expect(ratio(3, 24).replace(/\s/g, " ")).toBe("12,5 % (3 de 24)");
  });
  it("sin casos no inventa un cero", () => {
    expect(ratio(0, 0)).toBe("Sin datos");
  });
});

describe("isSmallSample", () => {
  it("marca las muestras pequeñas, pero no la ausencia de datos", () => {
    expect(isSmallSample(0)).toBe(false);
    expect(isSmallSample(1)).toBe(true);
    expect(isSmallSample(SMALL_SAMPLE)).toBe(false);
  });
});

describe("financeCsv", () => {
  it("lleva el mes, los céntimos y las definiciones", () => {
    const lines = financeCsv([row]).split("\r\n");
    expect(lines[0]).toContain("ventas_netas_centimos");
    expect(lines[1]).toBe(
      '"2026-12","no","2420","1210","0","1210","210","150","2","1","0","5","2"',
    );
    expect(financeCsv([row])).toContain('"Comisión de Glivik"');
  });
});
