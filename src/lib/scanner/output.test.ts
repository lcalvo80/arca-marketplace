import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createZip } from "@/lib/package/zip-writer";
import { analyzePackage, type ScanInput } from "./analyze";
import { readScanOutput, REPORT_MAX_BYTES } from "./output";

const enc = (s: string) => new TextEncoder().encode(s);
const zip = createZip(
  ["artifact.html", "INSTALL.md", "PROMPT.md", "LICENSE.md", "TESTS.md"].map(
    (name) => ({ name, data: enc(`<p>${name}</p>`) }),
  ),
);
const input: ScanInput = {
  fileName: "app.zip",
  sha256: createHash("sha256").update(zip).digest("hex"),
  productId: "11111111-1111-4111-8111-111111111111",
  version: "1.0.0",
  license: "personal",
};
const good = analyzePackage(input, zip);
if (!good.ok) throw new Error("El paquete de la prueba debería pasar");
const { zip: final, ...report } = good;
const json = (value: unknown) => enc(JSON.stringify(value));

describe("readScanOutput (MOD-01: lo que sale del aislamiento no es de fiar)", () => {
  it("acepta un informe correcto", () => {
    expect(readScanOutput(input, json(report), final)).toEqual(good);
  });

  it("acepta un rechazo sin paquete final", () => {
    const rejected = {
      ok: false,
      stage: "validacion",
      findings: [{ code: "zip-slip", severity: "block", message: "x" }],
    };
    expect(readScanOutput(input, json(rejected), null)).toEqual(rejected);
  });

  const blocked = {
    ...report,
    findings: [{ code: "x", severity: "block", message: "x" }],
  };
  it.each<[string, Uint8Array | null, Uint8Array | null]>([
    ["sin informe", null, final],
    ["informe enorme", new Uint8Array(REPORT_MAX_BYTES + 1), final],
    ["informe que no es JSON", enc("hola"), final],
    ["informe con otra forma", json({ ok: true }), final],
    [
      "rechazo sin motivo",
      json({ ok: false, stage: "formato", findings: [] }),
      null,
    ],
    ["aprobado con avisos que bloquean", json(blocked), final],
    ["aprobado sin paquete", json(report), null],
    ["paquete que no es un ZIP", json(report), enc("hola")],
  ])("%s: cuenta como fallo, no como aprobado", (_, r, z) => {
    expect(() => readScanOutput(input, r, z)).toThrow();
  });

  it("no acepta el resultado de otro producto ni de otra versión", () => {
    for (const other of [
      { ...input, productId: "22222222-2222-4222-8222-222222222222" },
      { ...input, version: "2.0.0" },
    ])
      expect(() => readScanOutput(other, json(report), final)).toThrow();
  });
});
