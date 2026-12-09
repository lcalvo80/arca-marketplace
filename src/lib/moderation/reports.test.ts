import { describe, expect, it } from "vitest";
import {
  decisionSchema,
  liftSchema,
  reasonLabel,
  reportSchema,
  REPORT_REASONS,
  URGENT_REASONS,
} from "./reports";

const artifactId = "6f1c2c1e-6c55-4d58-9d43-6d3a6f3f2a10";
const reportId = "1d2b6c0a-3a6e-4c0f-8f0b-2b5c4c3e9a01";

describe("reportSchema (MOD-05)", () => {
  it("acepta una denuncia válida y quita el enlace vacío", () => {
    const r = reportSchema.parse({
      artifactId,
      reason: "broken",
      details: "  La descarga se corta y el ZIP no abre.  ",
      evidence: "",
    });
    expect(r.details).toBe("La descarga se corta y el ZIP no abre.");
    expect(r.evidence).toBeUndefined();
  });

  it("pide motivo conocido, detalle suficiente y enlace https", () => {
    const base = { artifactId, details: "x".repeat(30), evidence: "" };
    expect(reportSchema.safeParse({ ...base, reason: "spam" }).success).toBe(
      false,
    );
    expect(
      reportSchema.safeParse({ ...base, reason: "other", details: "corto" })
        .success,
    ).toBe(false);
    expect(
      reportSchema.safeParse({
        ...base,
        reason: "other",
        evidence: "http://ejemplo.com",
      }).success,
    ).toBe(false);
    expect(
      reportSchema.safeParse({
        ...base,
        reason: "other",
        evidence: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("derechos de autor o marca piden prueba o un detalle largo", () => {
    const short = { artifactId, reason: "copyright", details: "x".repeat(30) };
    const r = reportSchema.safeParse({ ...short, evidence: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["evidence"]);
    expect(
      reportSchema.safeParse({
        ...short,
        evidence: "https://ejemplo.com/obra",
      }).success,
    ).toBe(true);
    expect(
      reportSchema.safeParse({
        ...short,
        reason: "trademark",
        details: "x".repeat(60),
        evidence: "",
      }).success,
    ).toBe(true);
  });

  it("los motivos urgentes están entre los motivos y tienen etiqueta", () => {
    for (const r of URGENT_REASONS) expect(REPORT_REASONS).toContain(r);
    for (const r of REPORT_REASONS) expect(reasonLabel(r)).not.toBe(r);
    expect(reasonLabel("antiguo")).toBe("antiguo");
  });
});

describe("decisionSchema", () => {
  const base = { reportId, note: "", suspend: false };

  it("en revisión no pide motivo", () => {
    expect(
      decisionSchema.safeParse({ ...base, status: "reviewing" }).success,
    ).toBe(true);
  });

  it("resolver o descartar pide motivo", () => {
    expect(
      decisionSchema.safeParse({ ...base, status: "resolved" }).success,
    ).toBe(false);
    expect(
      decisionSchema.safeParse({
        ...base,
        status: "dismissed",
        note: "No hay infracción.",
      }).success,
    ).toBe(true);
  });

  it("no se suspende al descartar ni se reabre", () => {
    const r = decisionSchema.safeParse({
      ...base,
      status: "dismissed",
      note: "No hay infracción.",
      suspend: true,
    });
    expect(r.error?.issues[0]?.path).toEqual(["suspend"]);
    expect(decisionSchema.safeParse({ ...base, status: "open" }).success).toBe(
      false,
    );
  });

  it("levantar la suspensión pide motivo", () => {
    expect(liftSchema.safeParse({ artifactId, reason: "ok" }).success).toBe(
      false,
    );
    expect(
      liftSchema.safeParse({ artifactId, reason: "Recurso aceptado." }).success,
    ).toBe(true);
  });
});
