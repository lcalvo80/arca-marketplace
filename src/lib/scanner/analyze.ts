import { createHash } from "node:crypto";
import { assemblePackage } from "@/lib/package/assemble";
import type { Manifest } from "@/lib/package/manifest";
import { hasBlocking, type Finding } from "@/lib/upload/findings";
import type { RejectionStage } from "@/lib/upload/rejections";
import { validatePackage } from "@/lib/upload/validate";

/*
 * Análisis completo de un paquete (MOD-01, MOD-02): revisa el ZIP y monta el
 * paquete final. Es lo que se ejecuta dentro del entorno aislado; aquí no se
 * puede usar red, base de datos ni claves.
 */

export type ScanInput = {
  fileName: string;
  /** Huella declarada al reservar la subida. */
  sha256: string;
  productId: string;
  version: string;
  license: "personal" | "commercial";
};

export type ScanResult =
  | {
      ok: true;
      findings: Finding[];
      manifest: Manifest;
      docs: { prompt: string; tests: string };
      zip: Uint8Array;
    }
  | { ok: false; stage: RejectionStage; findings: Finding[] };

export function analyzePackage(
  input: ScanInput,
  bytes: Uint8Array,
): ScanResult {
  const block = (code: string, message: string): Finding => ({
    code,
    severity: "block",
    message,
  });
  if (createHash("sha256").update(bytes).digest("hex") !== input.sha256)
    return {
      ok: false,
      stage: "validacion",
      findings: [
        block("upload-mismatch", "El archivo recibido no es el que se eligió."),
      ],
    };

  const result = validatePackage(input.fileName, bytes);
  if (!result.ok || hasBlocking(result.findings))
    return { ok: false, stage: "validacion", findings: result.findings };
  if (result.kind !== "zip")
    return {
      ok: false,
      stage: "formato",
      findings: [
        block(
          "package-not-zip",
          "El paquete tiene que ser un .zip con el formato de la plantilla.",
        ),
      ],
    };

  // PKG-02: el manifiesto definitivo y el ZIP exacto que recibirá el comprador.
  const assembled = assemblePackage({
    bytes,
    productId: input.productId,
    version: input.version,
    license: input.license,
  });
  const findings = [...result.findings, ...assembled.findings];
  if (!assembled.ok) return { ok: false, stage: "montaje", findings };
  return {
    ok: true,
    findings,
    manifest: assembled.manifest,
    docs: assembled.docs,
    zip: assembled.zip,
  };
}
