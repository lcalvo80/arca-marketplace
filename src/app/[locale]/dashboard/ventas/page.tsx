import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { getMyOrders } from "@/lib/creator/queries";
import {
  periodStart,
  summarizeSales,
  type Bucket,
  type Period,
} from "@/lib/creator/sales";
import { formatPrice } from "@/lib/format";
import { requireUser } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ventas", robots: { index: false } };

const STATUS: Record<string, string> = {
  pending: "Pendiente",
  paid: "Pagado",
  refunded: "Reembolsado",
  failed: "Fallido",
};

export default function SalesPage({
  searchParams,
}: PageProps<"/[locale]/dashboard/ventas">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Sales searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

function Chart({ buckets, period }: { buckets: Bucket[]; period: Period }) {
  const max = Math.max(...buckets.map((b) => b.netCents), 1);
  const width = 720;
  const height = 200;
  const gap = period === "30d" ? 4 : 10;
  const bar = (width - gap * (buckets.length - 1)) / buckets.length;
  const step = period === "30d" ? 5 : 1;
  return (
    <figure className="space-y-2">
      <svg
        viewBox={`0 0 ${width} ${height + 24}`}
        role="img"
        aria-label="Ingresos netos por periodo"
        className="h-auto w-full"
      >
        {buckets.map((b, i) => {
          const h = (b.netCents / max) * height;
          const x = i * (bar + gap);
          return (
            <g key={b.key}>
              <rect
                x={x}
                y={height - h}
                width={bar}
                height={Math.max(h, b.netCents > 0 ? 2 : 1)}
                rx={2}
                className={b.netCents > 0 ? "fill-primary" : "fill-muted"}
              >
                <title>{`${b.label}: ${formatPrice(b.netCents, "EUR", "es-ES", "0 €")} · ${b.count} ventas`}</title>
              </rect>
              {i % step === 0 ? (
                <text
                  x={x + bar / 2}
                  y={height + 18}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[11px]"
                >
                  {b.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <figcaption className="text-muted-foreground text-sm">
        Ingresos netos (lo que te queda tras la comisión), en euros.
      </figcaption>
    </figure>
  );
}

async function Sales({
  searchParams,
}: Pick<PageProps<"/[locale]/dashboard/ventas">, "searchParams">) {
  const user = await requireUser("/dashboard/ventas", ["creator", "admin"]);
  if (user.role === "creator" && !user.creatorAgreementAccepted)
    redirect("/onboarding/creador");
  const { periodo } = await searchParams;
  const period: Period = periodo === "12m" ? "12m" : "30d";
  const now = new Date();
  const orders = await getMyOrders(periodStart(period, now));
  const summary = summarizeSales(orders, period, now);

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <Link
          href="/dashboard"
          className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.5} aria-hidden />
          Panel
        </Link>
        <h1 className="text-4xl font-semibold">Ventas e ingresos</h1>
        <p className="text-muted-foreground text-sm">
          Los cobros con Stripe se activarán más adelante. Cuando estén listos,
          desde aquí podrás ir a tu cuenta de cobros.
        </p>
      </div>

      <nav aria-label="Periodo" className="flex gap-2">
        {(["30d", "12m"] as const).map((p) => (
          <Link
            key={p}
            href={`/dashboard/ventas?periodo=${p}`}
            aria-current={p === period ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm",
              p === period
                ? "border-ring bg-card font-medium"
                : "text-muted-foreground hover:bg-muted",
            )}
          >
            {p === "30d" ? "Últimos 30 días" : "Últimos 12 meses"}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ["Ventas", String(summary.count)],
          [
            "Cobrado (IVA incl.)",
            formatPrice(summary.grossCents, "EUR", "es-ES", "0 €"),
          ],
          [
            "Comisión de Arca",
            formatPrice(summary.feeCents, "EUR", "es-ES", "0 €"),
          ],
          [
            "Ingresos netos",
            formatPrice(summary.netCents, "EUR", "es-ES", "0 €"),
          ],
        ].map(([label, value]) => (
          <div key={label} className="bg-card rounded-2xl border p-5">
            <p className="text-muted-foreground text-sm">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      {summary.taxCents > 0 ? (
        <p className="text-muted-foreground -mt-4 text-sm">
          Del importe cobrado,{" "}
          {formatPrice(summary.taxCents, "EUR", "es-ES", "0 €")} son IVA: lo
          declara e ingresa Arca. Tus ingresos netos ya lo descuentan.
        </p>
      ) : null}

      {summary.count > 0 ? (
        <Chart buckets={summary.buckets} period={period} />
      ) : null}

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Pedidos</h2>
        {orders.length === 0 ? (
          <EmptyState
            title="Sin pedidos en este periodo"
            description="Cuando alguien compre, lo verás aquí."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full text-sm">
              <caption className="sr-only">Pedidos del periodo</caption>
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Fecha
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Artefacto
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Estado
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Importe
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Neto
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {orders.slice(0, 100).map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 tabular-nums">
                      {new Intl.DateTimeFormat("es-ES", {
                        dateStyle: "medium",
                      }).format(new Date(o.createdAt))}
                    </td>
                    <td className="px-4 py-3">{o.artifactTitle}</td>
                    <td className="px-4 py-3">
                      {STATUS[o.status] ?? o.status}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatPrice(o.amountCents, o.currency, "es-ES", "0 €")}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatPrice(o.netCents, o.currency, "es-ES", "0 €")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
