import type { Database } from "@/lib/supabase/database.types";
import { csvCell } from "./reconciliation";

/*
 * Indicadores del panel (GTM-04, ADM-01). Las cifras las calcula la base de
 * datos; aquí solo están sus nombres, sus definiciones y las ratios.
 */

type Functions = Database["public"]["Functions"];
export type WorkQueue = Functions["admin_work_queues"]["Returns"][number];
export type FinanceKpi = Functions["admin_finance_kpis"]["Returns"][number];
export type BusinessKpi = Functions["admin_business_kpis"]["Returns"][number];
export type CatalogKpi = Functions["admin_catalog_kpis"]["Returns"][number];

/** Con menos casos que estos, un porcentaje dice poco: se marca. */
export const SMALL_SAMPLE = 30;

/** Colas de trabajo: a dónde llevan y qué significa «fuera de plazo» en cada una. */
export const QUEUES: Record<
  string,
  { label: string; href: string; late: string | null }
> = {
  review: { label: "Productos por revisar", href: "/admin", late: null },
  reports: { label: "Denuncias", href: "/admin/reportes", late: "urgentes" },
  appeals: {
    label: "Reclamaciones de creadores",
    href: "/admin/reportes",
    late: "fuera de plazo",
  },
  tickets: {
    label: "Casos de soporte",
    href: "/admin/soporte",
    late: "fuera de plazo",
  },
  refunds: {
    label: "Devoluciones",
    href: "/admin/devoluciones",
    late: "fuera de plazo",
  },
  disputes: {
    label: "Disputas por responder",
    href: "/admin/disputas",
    late: "vencen en 3 días o menos",
  },
  reconciliation: {
    label: "Diferencias con Stripe",
    href: "/admin/contabilidad",
    late: "confirmadas",
  },
  adjustments: {
    label: "Ajustes por aprobar",
    href: "/admin/contabilidad",
    late: null,
  },
  stuck_orders: {
    label: "Pagos sin terminar desde hace más de 1 hora",
    href: "/admin/contabilidad",
    late: null,
  },
};

/** «12 % (3 de 25)»; sin casos, «Sin datos». */
export function ratio(part: number, whole: number): string {
  if (whole <= 0) return "Sin datos";
  const percent = new Intl.NumberFormat("es-ES", {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(part / whole);
  return `${percent} (${part} de ${whole})`;
}

/** Hay casos, pero tan pocos que el porcentaje no es fiable. */
export function isSmallSample(whole: number): boolean {
  return whole > 0 && whole < SMALL_SAMPLE;
}

/** Definición de cada cifra: se muestra en el panel y viaja en el informe. */
export const DEFINITIONS: readonly [name: string, meaning: string][] = [
  [
    "Ventas brutas",
    "Todo lo cobrado a compradores ese mes, IVA incluido, según el libro contable.",
  ],
  [
    "Ventas netas",
    "Ventas brutas menos lo devuelto y lo perdido en disputas ese mes, aunque la venta fuera de un mes anterior.",
  ],
  [
    "IVA",
    "IVA de las ventas del mes menos el de las devoluciones. No es la liquidación del impuesto: la hace el asesor.",
  ],
  [
    "Comisión de Glivik",
    "Lo que se queda Glivik, sin IVA y descontadas las devoluciones. Aún no resta lo que cobra Stripe.",
  ],
  [
    "Pagos completados",
    "De los pagos empezados ese mes, cuántos acabaron en venta.",
  ],
  [
    "Pedidos devueltos",
    "Pedidos con alguna devolución ese mes, comparados con las ventas de ese mismo mes.",
  ],
  ["Disputas", "Disputas abiertas ese mes por bancos o compradores."],
  [
    "Instalaciones que funcionan",
    "De quienes contestaron si pudieron instalarlo, cuántos dijeron que sí. Cuenta su última respuesta.",
  ],
  [
    "Compradores que repiten",
    "Personas con dos o más compras de pago, entre todas las que han comprado.",
  ],
];

const COLUMNS = [
  "mes",
  "mes_cerrado",
  "ventas_brutas_centimos",
  "devuelto_centimos",
  "disputas_perdidas_centimos",
  "ventas_netas_centimos",
  "iva_centimos",
  "comision_glivik_centimos",
  "ventas",
  "pedidos_devueltos",
  "disputas_abiertas",
  "pagos_empezados",
  "pagos_completados",
] as const;

/** Informe económico mensual, con las definiciones al final. */
export function financeCsv(rows: FinanceKpi[]): string {
  const lines = [COLUMNS.join(",")];
  for (const r of rows)
    lines.push(
      [
        r.month.slice(0, 7),
        r.period_closed ? "sí" : "no",
        r.gross_cents,
        r.refunded_cents,
        r.lost_disputes_cents,
        r.net_cents,
        r.vat_cents,
        r.fee_cents,
        r.sales,
        r.refunded_orders,
        r.disputes,
        r.checkouts,
        r.checkouts_paid,
      ]
        .map(csvCell)
        .join(","),
    );
  lines.push("", "definicion,significado");
  for (const definition of DEFINITIONS)
    lines.push(definition.map(csvCell).join(","));
  // BOM para que las hojas de cálculo lean bien las tildes.
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
