/** Esperas entre comprobaciones del pedido tras pagar (ms): unos dos minutos. */
const DELAYS = [
  2_000, 2_000, 2_000, 3_000, 3_000, 5_000, 5_000, 8_000, 10_000, 15_000,
  20_000, 20_000, 25_000,
] as const;

/** Cuánto esperar para la siguiente comprobación; null si ya no se repite. */
export function nextCheckDelay(checksDone: number): number | null {
  return DELAYS[checksDone] ?? null;
}
