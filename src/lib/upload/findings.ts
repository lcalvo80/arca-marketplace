/**
 * Resultado del análisis de un archivo subido.
 * - block: no se acepta (el archivo se borra).
 * - warn: se acepta, pero queda marcado para que el admin lo revise con atención.
 */
export type Severity = "block" | "warn";

export type Finding = {
  code: string;
  severity: Severity;
  message: string;
  /** Archivo dentro del zip, si aplica. */
  file?: string;
  /** Datos del mensaje para traducirlo por su código (C9). */
  params?: Record<string, string | number>;
};

export function hasBlocking(findings: readonly Finding[]): boolean {
  return findings.some((f) => f.severity === "block");
}
