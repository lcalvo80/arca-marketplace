import type { Database } from "@/lib/supabase/database.types";

export type ReconciliationException =
  Database["public"]["Functions"]["admin_reconciliation"]["Returns"][number];
export type ReconciliationRun =
  Database["public"]["Functions"]["admin_reconciliation_runs"]["Returns"][number];

/** Qué significa cada incidencia, en palabras de finanzas (PAY-05). */
export const RECONCILIATION_LABELS: Record<string, string> = {
  missed_webhook: "Aviso de Stripe perdido (recuperado)",
  unconfirmed_payment: "Cobrado en Stripe, pedido sin confirmar",
  charge_without_order: "Cobro sin pedido",
  order_without_charge: "Pedido cobrado sin pago en Stripe",
  amount_mismatch: "Importe distinto",
  currency_mismatch: "Moneda distinta",
  missing_sale: "Venta sin asiento en el libro",
  refund_mismatch: "Devolución que no cuadra",
  transfer_mismatch: "Transferencia al creador que no cuadra",
  missing_dispute: "Disputa sin asiento en el libro",
  payout_failed: "Transferencia a tu banco fallida",
};

export const RECONCILIATION_STATUS: Record<
  ReconciliationException["status"],
  string
> = {
  pending: "En espera",
  open: "Abierta",
  resolved: "Resuelta",
  closed: "Cerrada",
};

/**
 * Una celda de CSV segura: entre comillas y sin fórmulas (una celda que
 * empieza por =, +, - o @ se ejecutaría al abrirla en una hoja de cálculo).
 */
export function csvCell(value: string | number | boolean | null): string {
  if (value === null) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

const COLUMNS = [
  "estado",
  "tipo",
  "referencia_stripe",
  "pedido",
  "esperado_centimos",
  "en_glivik_centimos",
  "detalle",
  "vista_por_primera_vez",
  "vista_por_ultima_vez",
  "asignada_a",
  "cerrada_por",
  "resolucion",
] as const;

/** Informe de incidencias para finanzas (una fila por incidencia). */
export function reconciliationCsv(rows: ReconciliationException[]): string {
  const lines = [COLUMNS.join(",")];
  for (const r of rows) {
    lines.push(
      [
        RECONCILIATION_STATUS[r.status],
        RECONCILIATION_LABELS[r.kind] ?? r.kind,
        r.provider_ref,
        r.order_id,
        r.expected_cents,
        r.actual_cents,
        r.detail,
        r.first_seen_at,
        r.last_seen_at,
        r.assigned_to,
        r.closed_by,
        r.resolution,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  // BOM para que las hojas de cálculo lean bien las tildes.
  return `﻿${lines.join("\r\n")}\r\n`;
}
