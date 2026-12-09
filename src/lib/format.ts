/** Formato de precios y valoraciones. Los importes siempre llegan en céntimos. */

export type Currency = "EUR" | "USD";

export function formatPrice(
  amountCents: number,
  currency: Currency = "EUR",
  locale = "es-ES",
  freeLabel = "Gratis",
): string {
  if (!Number.isInteger(amountCents) || amountCents < 0) {
    throw new RangeError("amountCents debe ser un entero mayor o igual que 0");
  }
  if (amountCents === 0) return freeLabel;
  const hasCents = amountCents % 100 !== 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amountCents / 100);
}

/** Relleno de cada estrella (0, 0.5 o 1) para una valoración de 0 a 5, redondeada a medias. */
export function starFills(rating: number, max = 5): number[] {
  const clamped = Math.min(
    Math.max(Number.isFinite(rating) ? rating : 0, 0),
    max,
  );
  const rounded = Math.round(clamped * 2) / 2;
  return Array.from({ length: max }, (_, i) =>
    Math.min(Math.max(rounded - i, 0), 1),
  );
}

export function formatRating(rating: number, locale = "es-ES"): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rating);
}

/** Importe con signo (saldos que pueden ser negativos): «−6,61 €». */
export function formatSignedPrice(
  amountCents: number,
  currency: Currency = "EUR",
  locale = "es-ES",
): string {
  if (!Number.isInteger(amountCents)) {
    throw new RangeError("amountCents debe ser un entero");
  }
  if (amountCents === 0) {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(0);
  }
  const abs = formatPrice(Math.abs(amountCents), currency, locale);
  return amountCents < 0 ? `−${abs}` : abs;
}
