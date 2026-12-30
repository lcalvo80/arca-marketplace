import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { localePath } from "@/lib/i18n/redirect";
import { getMyOrders } from "@/lib/creator/queries";
import {
  periodStart,
  summarizeSales,
  type Bucket,
  type Period,
  type SaleLike,
} from "@/lib/creator/sales";
import { formatPrice, formatSignedPrice } from "@/lib/format";
import { intlLocale, toLocale } from "@/lib/i18n/locale";
import { requireUser } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/ventas">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "dashboardSales",
  });
  return { title: t("title"), robots: { index: false } };
}

/** Pedidos en los que hubo cobro, con lo que pasó después. */
const SOLD = new Set<SaleLike["status"]>([
  "processing",
  "paid",
  "refund_pending",
  "refunded",
  "disputed",
]);

type T = Awaited<ReturnType<typeof getTranslations<"dashboardSales">>>;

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

function Chart({
  buckets,
  period,
  t,
  money,
}: {
  buckets: Bucket[];
  period: Period;
  t: T;
  money: (cents: number) => string;
}) {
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
        aria-label={t("chartLabel")}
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
                <title>
                  {t("chartBar", {
                    label: b.label,
                    net: money(b.netCents),
                    count: b.count,
                  })}
                </title>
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
        {t("chartCaption")}
      </figcaption>
    </figure>
  );
}

async function Sales({
  searchParams,
}: Pick<PageProps<"/[locale]/dashboard/ventas">, "searchParams">) {
  const user = await requireUser("/dashboard/ventas", ["creator", "admin"]);
  if (user.role === "creator" && !user.creatorAgreementAccepted)
    redirect((await localePath())("/onboarding/creador"));
  const { periodo } = await searchParams;
  const period: Period = periodo === "12m" ? "12m" : "30d";
  const now = new Date();
  const [orders, t, statusLabel, locale] = await Promise.all([
    getMyOrders(periodStart(period, now)),
    getTranslations("dashboardSales"),
    getTranslations("orderStatus"),
    getLocale(),
  ]);
  const nf = intlLocale(toLocale(locale));
  const summary = summarizeSales(orders, period, now, nf);
  const zero = formatSignedPrice(0, "EUR", nf);
  const money = (cents: number, currency: "EUR" | "USD" = "EUR") =>
    formatPrice(cents, currency, nf, zero);
  // Un intento sin pagar no es una venta: no aparece en la lista.
  const sales = orders.filter((o) => SOLD.has(o.status)).slice(0, 100);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(nf, { dateStyle: "medium" }).format(new Date(iso));

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <Link
          href="/dashboard"
          className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.5} aria-hidden />
          {t("back")}
        </Link>
        <h1 className="text-4xl font-semibold">{t("heading")}</h1>
        <p className="text-muted-foreground text-sm">{t("lead")}</p>
      </div>

      <nav aria-label={t("period")} className="flex gap-2">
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
            {p === "30d" ? t("last30") : t("last12")}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          [t("stats.sales"), String(summary.count)],
          [t("stats.gross"), money(summary.grossCents)],
          [t("stats.fee"), money(summary.feeCents)],
          [t("stats.net"), money(summary.netCents)],
        ].map(([label, value]) => (
          <div key={label} className="bg-card rounded-2xl border p-5">
            <p className="text-muted-foreground text-sm">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      {summary.taxCents > 0 ? (
        <p className="text-muted-foreground -mt-4 text-sm">
          {t("tax", { tax: money(summary.taxCents) })}
        </p>
      ) : null}

      {summary.count > 0 ? (
        <Chart buckets={summary.buckets} period={period} t={t} money={money} />
      ) : null}

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">{t("orders")}</h2>
        {sales.length === 0 ? (
          <EmptyState title={t("emptyTitle")} description={t("emptyLead")} />
        ) : (
          <>
            {/* En móvil, una tarjeta por venta: la tabla cortaba lo que gana. */}
            <ul className="space-y-3 sm:hidden">
              {sales.map((o) => (
                <li key={o.id} className="space-y-3 rounded-2xl border p-4">
                  <div className="space-y-1">
                    <p className="font-medium break-words">{o.artifactTitle}</p>
                    <p className="text-muted-foreground text-sm">
                      {date(o.createdAt)} · {statusLabel(o.status)}
                    </p>
                  </div>
                  <dl className="flex justify-between gap-4 text-sm">
                    <div>
                      <dt className="text-muted-foreground">
                        {t("table.amount")}
                      </dt>
                      <dd className="tabular-nums">
                        {money(o.amountCents, o.currency)}
                      </dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-muted-foreground">
                        {t("table.net")}
                      </dt>
                      <dd className="font-semibold tabular-nums">
                        {money(o.netCents, o.currency)}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
            <div
              role="region"
              aria-label={t("table.caption")}
              tabIndex={0}
              className="hidden overflow-x-auto rounded-2xl border sm:block"
            >
              <table className="w-full text-sm">
                <caption className="sr-only">{t("table.caption")}</caption>
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("table.date")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("table.artifact")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("table.status")}
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      {t("table.amount")}
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      {t("table.net")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sales.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-3 tabular-nums">
                        {date(o.createdAt)}
                      </td>
                      <td className="px-4 py-3">{o.artifactTitle}</td>
                      <td className="px-4 py-3">{statusLabel(o.status)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {money(o.amountCents, o.currency)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {money(o.netCents, o.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
