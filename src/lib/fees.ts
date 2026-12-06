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
