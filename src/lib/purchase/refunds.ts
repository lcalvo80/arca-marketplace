import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";

/*
 * Devoluciones (SUP-04, SUP-05). La base de datos decide qué se puede pedir y
 * cuánto se devuelve; aquí solo se validan los formularios y se ordenan los
 * textos.
 */

export type RefundReason = Database["public"]["Enums"]["refund_reason"];
export type RefundRemedy = Database["public"]["Enums"]["refund_remedy"];
export type RefundStatus = Database["public"]["Enums"]["refund_request_status"];

export const REFUND_REASONS = [
  "not_supplied",
  "not_conforming",
  "incompatible",
  "withdrawal",
  "other",
] as const satisfies readonly RefundReason[];

export const REFUND_REMEDIES = [
  "correction",
  "price_reduction",
  "termination",
  "withdrawal",
  "rejected",
] as const satisfies readonly RefundRemedy[];

/** Vías que solo usa finanzas porque devuelven dinero. */
export function remedyMovesMoney(remedy: RefundRemedy): boolean {
  return remedy !== "correction" && remedy !== "rejected";
}

/** Solicitudes que siguen en marcha: no se puede abrir otra. */
export function isRefundOpen(status: RefundStatus): boolean {
  return status === "open" || status === "correcting" || status === "approved";
}

export const DETAILS_MAX = 2000;

export const refundRequestSchema = z.object({
  orderId: z.uuid(),
  reason: z.enum(REFUND_REASONS),
  details: z
    .string()
    .trim()
    .min(10, "Explica qué pasa (al menos 10 caracteres).")
    .max(DETAILS_MAX, "El texto es demasiado largo."),
});

/** «12,50» o «12.5» → 1250 céntimos; null si no es un importe válido. */
export function parseEuros(value: string): number | null {
  const v = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return null;
  const cents = Math.round(Number(v) * 100);
  return cents > 0 ? cents : null;
}

export const refundDecisionSchema = z
  .object({
    target: z.uuid(),
    remedy: z.enum(REFUND_REMEDIES),
    amount: z.string().optional(),
    note: z.string().trim().max(1000, "El texto es demasiado largo."),
  })
  .superRefine((d, ctx) => {
    if (
      (d.remedy === "correction" || d.remedy === "rejected") &&
      d.note.length < 10
    )
      ctx.addIssue({
        code: "custom",
        message:
          "Explica la decisión (al menos 10 caracteres): la recibe quien la pidió.",
      });
    if (d.remedy === "price_reduction" && parseEuros(d.amount ?? "") === null)
      ctx.addIssue({
        code: "custom",
        message: "Indica el importe a devolver en euros (por ejemplo, 3,50).",
      });
  });
