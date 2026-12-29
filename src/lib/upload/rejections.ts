import { createHash } from "node:crypto";
import type { Finding } from "./findings";

/*
 * Registro de los paquetes rechazados (C38, E02 del documento de demos). El
 * archivo se borra como siempre; queda su huella, el paso en que se rechazó y
 * los avisos del análisis, para que moderación vea los intentos.
 */

/** Paso en que se rechazó: análisis, formato V2 o montaje del paquete final. */
export type RejectionStage = "validacion" | "formato" | "montaje";

/** Avisos que se guardan como mucho por rechazo (igual que en la base de datos). */
export const MAX_STORED_FINDINGS = 50;

export type RejectionArgs = {
  target: string;
  file_name: string;
  file_size: number;
  sha256: string;
  stage: RejectionStage;
  findings: Finding[];
};

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** Datos para `record_package_rejection`: solo lo necesario, con límites. */
export function rejectionArgs(input: {
  artifactId: string;
  fileName: string;
  bytes: Uint8Array;
  stage: RejectionStage;
  findings: readonly Finding[];
}): RejectionArgs {
  const name = input.fileName.trim().slice(0, 255) || "paquete";
  return {
    target: input.artifactId,
    file_name: name,
    file_size: input.bytes.byteLength,
    sha256: sha256Hex(input.bytes),
    stage: input.stage,
    findings: input.findings.slice(0, MAX_STORED_FINDINGS).map((f) => ({
      code: f.code,
      severity: f.severity,
      message: f.message,
      ...(f.file ? { file: f.file } : {}),
      ...(f.params ? { params: f.params } : {}),
    })),
  };
}
