/**
 * Cálculo de la comisión de la plataforma.
 * Todo importe va en céntimos (enteros) para evitar errores de redondeo.
 * La comisión se expresa en puntos básicos (bps): 1500 bps = 15 %.
 */

export const MAX_FEE_BPS = 10_000;

export function platformFeeCents(amountCents: number, feeBps: number): number {
  if (!Number.isInteger(amountCents) || amountCents < 0) {
    throw new RangeError("amountCents debe ser un entero mayor o igual que 0");
  }
  if (!Number.isInteger(feeBps) || feeBps < 0 || feeBps > MAX_FEE_BPS) {
    throw new RangeError(`feeBps debe ser un entero entre 0 y ${MAX_FEE_BPS}`);
  }
  // Redondeo a favor del creador: la plataforma nunca cobra una fracción de más.
  return Math.floor((amountCents * feeBps) / MAX_FEE_BPS);
}

export function creatorPayoutCents(
  amountCents: number,
  feeBps: number,
): number {
  return amountCents - platformFeeCents(amountCents, feeBps);
}

/** Puntos básicos a porcentaje legible: 1500 → «15 %», 1250 → «12,5 %». */
export function formatBps(bps: number, locale = "es-ES"): string {
  const value = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(bps / 100);
  // En español el signo va separado («15 %»); en inglés, pegado («15%»).
  return locale.startsWith("en") ? `${value}%` : `${value} %`;
}

/**
 * Porcentaje escrito por una persona («12,5», «15») a puntos básicos.
 * Vacío devuelve null; un valor fuera de 0–100 o mal escrito, "invalid".
 */
export function percentToBps(raw: string): number | null | "invalid" {
  const text = raw.trim().replace(",", ".").replace(/\s*%$/, "");
  if (text === "") return null;
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) return "invalid";
  const bps = Math.round(Number(text) * 100);
  return bps <= MAX_FEE_BPS ? bps : "invalid";
}
