/** Agrega ventas para el gráfico y los totales del panel. Importes en céntimos. */

import type { Database } from "@/lib/supabase/database.types";

export type SaleLike = {
  amountCents: number;
  /** IVA incluido en el importe: lo ingresa Glivik, no es del creador. */
  taxCents?: number;
  feeCents: number;
  status: Database["public"]["Enums"]["order_status"];
  createdAt: string;
};

export type Period = "30d" | "12m";

export type Bucket = {
  key: string;
  label: string;
  netCents: number;
  count: number;
};

export type SalesSummary = {
  grossCents: number;
  taxCents: number;
  feeCents: number;
  netCents: number;
  count: number;
  refunded: number;
  buckets: Bucket[];
};

const MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

/** Fecha de inicio del periodo (en UTC), para pedir los pedidos. */
export function periodStart(period: Period, now: Date): Date {
  return period === "30d"
    ? new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() - 29,
        ),
      )
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
}

/** Mes abreviado: en español, los de siempre; en otro idioma, los de `Intl`. */
function month(d: Date, locale: string): string {
  if (locale.startsWith("es")) return MONTHS[d.getUTCMonth()];
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    timeZone: "UTC",
  }).format(d);
}

function emptyBuckets(period: Period, now: Date, locale: string): Bucket[] {
  const start = periodStart(period, now);
  if (period === "30d") {
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date(start.getTime() + i * 86_400_000);
      return {
        key: d.toISOString().slice(0, 10),
        label: `${d.getUTCDate()} ${month(d, locale)}`,
        netCents: 0,
        count: 0,
      };
    });
  }
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1),
    );
    return {
      key: d.toISOString().slice(0, 7),
      label: `${month(d, locale)} ${String(d.getUTCFullYear()).slice(2)}`,
      netCents: 0,
      count: 0,
    };
  });
}

/** Solo cuentan los pedidos pagados; los reembolsados se cuentan aparte. */
export function summarizeSales(
  orders: readonly SaleLike[],
  period: Period,
  now: Date,
  locale = "es-ES",
): SalesSummary {
  const buckets = emptyBuckets(period, now, locale);
  const index = new Map(buckets.map((b, i) => [b.key, i]));
  const summary: SalesSummary = {
    grossCents: 0,
    taxCents: 0,
    feeCents: 0,
    netCents: 0,
    count: 0,
    refunded: 0,
    buckets,
  };
  for (const o of orders) {
    if (o.status === "refunded") summary.refunded += 1;
    if (o.status !== "paid") continue;
    const key =
      period === "30d" ? o.createdAt.slice(0, 10) : o.createdAt.slice(0, 7);
    const i = index.get(key);
    if (i === undefined) continue;
    const tax = o.taxCents ?? 0;
    const net = o.amountCents - tax - o.feeCents;
    buckets[i].netCents += net;
    buckets[i].count += 1;
    summary.grossCents += o.amountCents;
    summary.taxCents += tax;
    summary.feeCents += o.feeCents;
    summary.netCents += net;
    summary.count += 1;
  }
  return summary;
}
