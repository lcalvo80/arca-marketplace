import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { templateZip } from "@/lib/package/template";
import { createZip } from "@/lib/package/zip-writer";
import { buildZip } from "@/lib/upload/test-zip";
import { analyzePackage, type ScanInput } from "./analyze";

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const enc = (s: string) => new TextEncoder().encode(s);
const GOOD = createZip(
  Object.entries({
    "artifact.html": "<!doctype html><title>x</title><p>hola</p>",
    "INSTALL.md": "# Instalar",
    "PROMPT.md": "# Prompt",
    "LICENSE.md": "# Licencia",
    "TESTS.md": "# Pruebas",
  }).map(([name, text]) => ({ name, data: enc(text) })),
);
const input = (bytes: Uint8Array, over: Partial<ScanInput> = {}) => ({
  fileName: "app.zip",
  sha256: sha(bytes),
  productId: "11111111-1111-4111-8111-111111111111",
  version: "1.0.0",
  license: "personal" as const,
  ...over,
});
const analyze = (bytes: Uint8Array, over?: Partial<ScanInput>) =>
  analyzePackage(input(bytes, over), bytes);

describe("analyzePackage (MOD-01, MOD-02)", () => {
  it("un paquete correcto sale montado, con su manifiesto y sus guías", () => {
    const r = analyze(GOOD);
    if (!r.ok) throw new Error(JSON.stringify(r));
    expect(r.manifest.version).toBe("1.0.0");
    expect(r.docs.prompt).toContain("Prompt");
    expect(sha(r.zip)).not.toBe(sha(GOOD));
  });

  it("el mismo paquete da siempre el mismo resultado", () => {
    expect(analyze(GOOD)).toEqual(analyze(GOOD));
  });

  it("rechaza un archivo distinto del que se declaró", () => {
    expect(analyze(GOOD, { sha256: "0".repeat(64) })).toMatchObject({
      ok: false,
      stage: "validacion",
      findings: [{ code: "upload-mismatch" }],
    });
  });

  it("rechaza rutas que salen de la carpeta", () => {
    const r = analyze(buildZip([{ name: "../fuera.html", data: "x" }]));
    expect(r).toMatchObject({ ok: false, stage: "validacion" });
  });

  it("rechaza un archivo suelto que no es un paquete", () => {
    const html = enc("<!doctype html><p>hola</p>");
    const r = analyze(html, { fileName: "app.html" });
    expect(r.ok).toBe(false);
  });

  it("rechaza en el montaje un paquete sin sus documentos", () => {
    const r = analyze(
      createZip([{ name: "artifact.html", data: enc("<p>hola</p>") }]),
    );
    expect(r).toMatchObject({ ok: false, stage: "montaje" });
  });

  it("analiza la plantilla que se ofrece a los creadores", () => {
    expect(analyze(templateZip()).ok).toBe(true);
  });
});
