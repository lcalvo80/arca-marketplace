import { describe, expect, it } from "vitest";
import {
  buildPreviewDocument,
  PREVIEW_CSP,
  PREVIEW_MAX_BYTES,
  PREVIEW_SANDBOX,
} from "./document";

describe("buildPreviewDocument", () => {
  it("pone la CSP antes que cualquier contenido del creador", () => {
    const doc = buildPreviewDocument(
      "<!DOCTYPE html><html><head><script>alert(1)</script></head><body>Hola</body></html>",
    )!;
    expect(doc.startsWith("<!doctype html><html><head><meta charset")).toBe(
      true,
    );
    expect(doc.indexOf("Content-Security-Policy")).toBeLessThan(
      doc.indexOf("<script>"),
    );
    expect(doc).not.toMatch(/<!DOCTYPE html>/);
    expect(doc).toContain("Hola");
  });

  it("rechaza documentos vacíos o demasiado grandes", () => {
    expect(buildPreviewDocument("   ")).toBeNull();
    expect(buildPreviewDocument("a".repeat(PREVIEW_MAX_BYTES + 1))).toBeNull();
  });
});

describe("política de la vista previa", () => {
  it("el sandbox solo permite scripts (nunca mismo origen, popups ni navegación)", () => {
    expect(PREVIEW_SANDBOX).toBe("allow-scripts");
  });

  it("la CSP bloquea red, formularios, base, objetos y marcos", () => {
    for (const rule of [
      "default-src 'none'",
      "connect-src 'none'",
      "form-action 'none'",
      "base-uri 'none'",
      "object-src 'none'",
      "frame-src 'none'",
      "worker-src 'none'",
    ]) {
      expect(PREVIEW_CSP).toContain(rule);
    }
    expect(PREVIEW_CSP).not.toMatch(/http:/);
  });
});
