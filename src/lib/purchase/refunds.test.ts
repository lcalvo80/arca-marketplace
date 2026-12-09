import { describe, expect, it } from "vitest";
import {
  isRefundOpen,
  parseEuros,
  refundDecisionSchema,
  refundRequestSchema,
  remedyMovesMoney,
} from "./refunds";

const ID = "1b000000-0000-4000-a000-000000000001";

describe("devoluciones (SUP-04, SUP-05)", () => {
  it("lee importes en euros con coma o punto", () => {
    expect(parseEuros("3,50")).toBe(350);
    expect(parseEuros("12.5")).toBe(1250);
    expect(parseEuros("9")).toBe(900);
    expect(parseEuros("0")).toBeNull();
    expect(parseEuros("-3")).toBeNull();
    expect(parseEuros("3,505")).toBeNull();
    expect(parseEuros("tres")).toBeNull();
  });

  it("la solicitud pide motivo y explicación", () => {
    expect(
      refundRequestSchema.safeParse({
        orderId: ID,
        reason: "withdrawal",
        details: "Quiero desistir de la compra.",
      }).success,
    ).toBe(true);
    expect(
      refundRequestSchema.safeParse({
        orderId: ID,
        reason: "withdrawal",
        details: "corto",
      }).success,
    ).toBe(false);
    expect(
      refundRequestSchema.safeParse({
        orderId: ID,
        reason: "porque sí",
        details: "Quiero desistir de la compra.",
      }).success,
    ).toBe(false);
  });

  it("el rechazo y la corrección se motivan; la rebaja lleva importe", () => {
    const base = { target: ID, note: "" };
    expect(
      refundDecisionSchema.safeParse({ ...base, remedy: "rejected" }).success,
    ).toBe(false);
    expect(
      refundDecisionSchema.safeParse({
        ...base,
        remedy: "rejected",
        note: "Funciona según la guía de instalación.",
      }).success,
    ).toBe(true);
    expect(
      refundDecisionSchema.safeParse({ ...base, remedy: "price_reduction" })
        .success,
    ).toBe(false);
    expect(
      refundDecisionSchema.safeParse({
        ...base,
        remedy: "price_reduction",
        amount: "3,00",
      }).success,
    ).toBe(true);
    expect(
      refundDecisionSchema.safeParse({ ...base, remedy: "termination" })
        .success,
    ).toBe(true);
  });

  it("solo las vías con dinero son de finanzas", () => {
    expect(remedyMovesMoney("rejected")).toBe(false);
    expect(remedyMovesMoney("correction")).toBe(false);
    expect(remedyMovesMoney("price_reduction")).toBe(true);
    expect(remedyMovesMoney("withdrawal")).toBe(true);
    expect(isRefundOpen("approved")).toBe(true);
    expect(isRefundOpen("failed")).toBe(false);
  });
});
