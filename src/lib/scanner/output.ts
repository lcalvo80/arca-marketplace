import { manifestSchema } from "@/lib/package/manifest";
import { GUIDE_DOC_MAX_CHARS } from "@/lib/package/assemble";
import { hasBlocking } from "@/lib/upload/findings";
import { PACKAGE_MAX_BYTES } from "@/lib/upload/limits";
import { isZip } from "@/lib/upload/zip";
import { z } from "@/lib/zod";
import type { ScanInput, ScanResult } from "./analyze";

/*
 * Lo que sale del entorno aislado también es dudoso: ha manejado un archivo no
 * confiable. Se comprueba entero antes de usarlo; si algo no cuadra cuenta como
 * fallo del análisis (se reintenta), nunca como aprobado.
 */

/** Tope del informe, para no leer una respuesta desmedida. */
export const REPORT_MAX_BYTES = 1024 * 1024;

const finding = z.object({
  code: z.string().min(1).max(80),
  severity: z.enum(["block", "warn"]),
  message: z.string().max(1000),
  file: z.string().max(1000).optional(),
  params: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
});

const report = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    findings: z.array(finding).max(5000),
    manifest: manifestSchema,
    docs: z.object({
      prompt: z.string().max(GUIDE_DOC_MAX_CHARS + 10),
      tests: z.string().max(GUIDE_DOC_MAX_CHARS + 10),
    }),
  }),
  z.object({
    ok: z.literal(false),
    stage: z.enum(["validacion", "formato", "montaje"]),
    findings: z.array(finding).min(1).max(5000),
  }),
]);

export function readScanOutput(
  input: ScanInput,
  reportBytes: Uint8Array | null,
  zip: Uint8Array | null,
): ScanResult {
  if (!reportBytes || reportBytes.byteLength > REPORT_MAX_BYTES)
    throw new Error("El análisis no ha dejado un informe válido");
  const parsed = report.parse(
    JSON.parse(new TextDecoder().decode(reportBytes)),
  );
  if (!parsed.ok) return parsed;
  if (
    hasBlocking(parsed.findings) ||
    parsed.manifest.productId !== input.productId ||
    parsed.manifest.version !== input.version ||
    !zip ||
    zip.byteLength > PACKAGE_MAX_BYTES ||
    !isZip(zip)
  )
    throw new Error("El resultado del análisis no es coherente");
  return { ...parsed, zip };
}
