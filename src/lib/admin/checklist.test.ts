import { describe, expect, it } from "vitest";
import { canApprove, reviewChecklist, type ChecklistInput } from "./checklist";

const base: ChecklistInput = {
  hasPackage: true,
  findings: [],
  hashMatches: true,
  hasCover: true,
  hasDemo: true,
  descriptionLength: 120,
  priceCents: 900,
};

const state = (input: ChecklistInput, label: string) =>
  reviewChecklist(input).find((c) => c.label.startsWith(label))?.state;

describe("reviewChecklist", () => {
  it("todo correcto se puede aprobar", () => {
    const checks = reviewChecklist(base);
    expect(checks.every((c) => c.state === "ok")).toBe(true);
    expect(canApprove(checks)).toBe(true);
  });

  it("los avisos no impiden aprobar; los bloqueos sí", () => {
    const warn: ChecklistInput = {
      ...base,
      hasDemo: false,
      descriptionLength: 10,
      hashMatches: null,
      findings: [{ code: "wasm", severity: "warn", message: "x" }],
    };
    expect(state(warn, "Análisis")).toBe("warn");
    expect(state(warn, "Demo")).toBe("warn");
    expect(state(warn, "El paquete no ha cambiado")).toBe("warn");
    expect(canApprove(reviewChecklist(warn))).toBe(true);

    const blocked: ChecklistInput = {
      ...base,
      findings: [{ code: "miner", severity: "block", message: "x" }],
    };
    expect(state(blocked, "Análisis")).toBe("fail");
    expect(canApprove(reviewChecklist(blocked))).toBe(false);
  });

  it.each<[Partial<ChecklistInput>, string]>([
    [{ hasPackage: false }, "Paquete"],
    [{ findings: null }, "Análisis"],
    [{ hashMatches: false }, "El paquete no ha cambiado"],
    [{ hasCover: false }, "Portada"],
    [{ priceCents: 50 }, "Precio"],
  ])("%j hace fallar «%s»", (change, label) => {
    const input = { ...base, ...change };
    expect(state(input, label)).toBe("fail");
    expect(canApprove(reviewChecklist(input))).toBe(false);
  });

  it("gratis es un precio válido", () => {
    expect(state({ ...base, priceCents: 0 }, "Precio")).toBe("ok");
  });

  it("el manifiesto v1 solo aparece en paquetes que lo llevan (PKG-02)", () => {
    expect(state(base, "Manifiesto")).toBeUndefined();
    expect(state({ ...base, manifestOk: true }, "Manifiesto")).toBe("ok");
    expect(state({ ...base, manifestOk: null }, "Manifiesto")).toBe("warn");
    const broken = { ...base, manifestOk: false };
    expect(state(broken, "Manifiesto")).toBe("fail");
    expect(canApprove(reviewChecklist(broken))).toBe(false);
  });

  it("sin prueba funcional no se aprueba, salvo que no haya combinaciones (MOD-03)", () => {
    expect(state(base, "Prueba funcional")).toBeUndefined();
    const none = { ...base, compat: { configured: false, tested: false } };
    expect(state(none, "Prueba funcional")).toBe("warn");
    expect(canApprove(reviewChecklist(none))).toBe(true);
    const missing = { ...base, compat: { configured: true, tested: false } };
    expect(state(missing, "Prueba funcional")).toBe("fail");
    expect(canApprove(reviewChecklist(missing))).toBe(false);
    const ok = { ...base, compat: { configured: true, tested: true } };
    expect(state(ok, "Prueba funcional")).toBe("ok");
  });
});
