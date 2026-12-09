import { describe, expect, it } from "vitest";
import {
  csvCell,
  reconciliationCsv,
  RECONCILIATION_LABELS,
} from "./reconciliation";
import { RECONCILIATION_KINDS } from "@/lib/stripe/reconcile";

describe("informe de conciliación (PAY-05)", () => {
  it("cada tipo de incidencia tiene su texto", () => {
    for (const kind of RECONCILIATION_KINDS)
      expect(RECONCILIATION_LABELS[kind], kind).toBeTruthy();
  });

  it("las celdas no ejecutan fórmulas y escapan comillas", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("-1+1")).toBe(`"'-1+1"`);
    expect(csvCell(-300)).toBe(`"-300"`);
    expect(csvCell(null)).toBe("");
  });

  it("una fila por incidencia, con cabecera", () => {
    const csv = reconciliationCsv([
      {
        id: "x",
        kind: "transfer_mismatch",
        status: "open",
        order_id: "o1",
        provider_ref: "pi_1",
        expected_cents: 720,
        actual_cents: 596,
        detail: "No cuadra",
        first_seen_at: "2026-12-20T05:13:00Z",
        last_seen_at: "2026-12-21T05:13:00Z",
        assigned_to: "ana",
        assigned_to_me: false,
        resolved_at: null,
        closed_by: null,
        resolution: null,
      },
    ]);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("estado,tipo,referencia_stripe");
    expect(lines[1]).toContain(
      '"Abierta","Transferencia al creador que no cuadra","pi_1"',
    );
  });
});
