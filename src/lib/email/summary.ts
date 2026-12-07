import type { Currency } from "@/lib/format";

const CURRENCIES: readonly Currency[] = ["EUR", "USD"];

/** Convierte {"EUR": 363} de la base de datos en importes por moneda (sin ceros). */
export function parseNetByCurrency(
  value: unknown,
): { currency: Currency; cents: number }[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const record = value as Record<string, unknown>;
  return CURRENCIES.flatMap((currency) => {
    const cents = Number(record[currency]);
    return Number.isFinite(cents) && cents !== 0
      ? [{ currency, cents: Math.round(cents) }]
      : [];
  });
}
