import { versionDate } from "@/lib/legal/version-date";
import { toLocale } from "@/lib/i18n/locale";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { PriceTag } from "@/components/marketplace/price-tag";
import { Button } from "@/components/ui/button";
import { isUuid } from "@/lib/creator/paths";
import {
  canRequestRefund,
  canRetry,
  getMyOrder,
  getMyRefundRequests,
} from "@/lib/purchase/orders";
import { isRefundOpen } from "@/lib/purchase/refunds";
import { requireUser } from "@/lib/supabase/session";
import { OrderWatcher } from "./order-watcher";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/pedidos/[id]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "orders",
  });
  return { title: t("order"), robots: { index: false } };
}

export default function OrderPage({
  params,
  searchParams,
}: PageProps<"/[locale]/pedidos/[id]">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Order params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Order({
  params,
  searchParams,
}: Pick<PageProps<"/[locale]/pedidos/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const user = await requireUser(`/pedidos/${id}`);
  if (!isUuid(id)) notFound();
  const [order, requests] = await Promise.all([
    getMyOrder(user.id, id),
    getMyRefundRequests(id),
  ]);
  if (!order) notFound();
  const sp = await searchParams;
  const justPaid = sp.pagado === "1";
  const refundSent = sp.devolucion === "1";
  // Stripe confirma el pago por su lado: puede llegar después que el comprador.
  const confirming =
    justPaid &&
    (order.status === "pending" || order.status === "requires_action");
  // La solicitud más reciente (SUP-04): su estado y la conversación.
  const request = requests[0] ?? null;
  const t = await getTranslations("orders");
  const r = await getTranslations("refunds");
  const status = await getTranslations("orderStatus");
  const format = await getFormatter();
  // «terminos@2026-12-09» se guarda como prueba; se enseña solo la fecha.
  const conditionsDate = (version: string) => {
    const day = versionDate(version) ?? version;
    return /^\d{4}-\d{2}-\d{2}$/.test(day)
      ? format.dateTime(new Date(day), { dateStyle: "long" })
      : day;
  };
  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: "long", timeStyle: "short" });

  return (
    <section className="mx-auto max-w-lg space-y-8">
      <header className="space-y-2">
        <p className="text-muted-foreground text-sm">
          <Link href="/pedidos" className="underline-offset-4 hover:underline">
            {t("back")}
          </Link>
        </p>
        <h1 className="text-4xl font-semibold">
          {order.status === "paid" && justPaid ? t("thanks") : t("order")}
        </h1>
      </header>

      {order.status !== "paid" && order.status !== "refunded" ? (
        <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
          {order.status === "processing"
            ? t("processing")
            : order.status === "refund_pending"
              ? t("refundPending")
              : order.status === "disputed"
                ? t("disputed")
                : confirming
                  ? t("confirming")
                  : t("incomplete")}
        </p>
      ) : null}

      {confirming ? <OrderWatcher /> : null}

      <dl className="bg-card shadow-soft divide-y rounded-2xl border">
        <Row label={t("artifact")}>
          {order.artifact ? (
            <Link
              href={`/a/${order.artifact.slug}`}
              className="text-link underline-offset-4 hover:underline"
            >
              {order.artifact.title}
            </Link>
          ) : (
            t("withdrawn")
          )}
        </Row>
        <Row label={t("status")}>{status(order.status)}</Row>
        <Row label={t("date")}>{dateTime(order.createdAt)}</Row>
        <Row label={t("total")}>
          <PriceTag amountCents={order.amountCents} currency={order.currency} />
        </Row>
        {order.refundedCents > 0 ? (
          <Row label={t("refunded")}>
            <PriceTag
              amountCents={order.refundedCents}
              currency={order.currency}
            />
          </Row>
        ) : null}
        {order.taxCents > 0 ? (
          <Row label={t("vat")}>
            <PriceTag amountCents={order.taxCents} currency={order.currency} />
          </Row>
        ) : null}
        <Row label={t("number")}>
          <span className="font-mono text-xs break-all">{order.id}</span>
        </Row>
      </dl>

      {refundSent ? (
        <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
          {t("refundSent")}
        </p>
      ) : null}

      {request ? (
        <section className="space-y-2 rounded-2xl border p-4">
          <h2 className="font-semibold">{t("refundTitle")}</h2>
          <p className="text-sm">
            {r(`reasons.${request.reason}`)} · {r(`statuses.${request.status}`)}
          </p>
          {request.remedy && request.status !== "failed" ? (
            <p className="text-sm">
              {r(`remedies.${request.remedy}`)}
              {request.amount_cents ? (
                <>
                  {" · "}
                  <PriceTag
                    amountCents={request.amount_cents}
                    currency={order.currency}
                  />
                </>
              ) : null}
            </p>
          ) : null}
          {request.decision_reason && request.status !== "failed" ? (
            <p className="text-muted-foreground text-sm">
              {request.decision_reason}
            </p>
          ) : null}
          {request.ticket_id ? (
            <Link
              href={`/account/tickets/${request.ticket_id}`}
              className="text-link inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
            >
              {t("refundCase")}
            </Link>
          ) : null}
        </section>
      ) : null}

      {order.waiverAcceptedAt ? (
        <p className="text-muted-foreground text-sm">
          {t("waiver", { date: dateTime(order.waiverAcceptedAt) })}
        </p>
      ) : null}

      {order.termsVersion && order.refundsVersion ? (
        <p className="text-muted-foreground text-sm">
          {t("accepted", {
            terms: conditionsDate(order.termsVersion),
            refunds: conditionsDate(order.refundsVersion),
          })}
        </p>
      ) : null}

      {order.status === "paid" ? (
        <Button asChild size="lg">
          <Link href="/library">{t("goLibrary")}</Link>
        </Button>
      ) : null}

      {/* Reintentar crea un intento nuevo; si el anterior sigue abierto, se continúa ese (ORD-04). */}
      {canRetry(order.status) && order.artifact && !justPaid ? (
        <Button asChild size="lg">
          <Link href={`/comprar/${order.artifact.slug}`}>{t("retry")}</Link>
        </Button>
      ) : null}

      {canRequestRefund(order) &&
      !requests.some((x) => isRefundOpen(x.status)) ? (
        <p>
          <Link
            href={`/pedidos/${order.id}/devolucion`}
            className="text-link inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
          >
            {t("requestRefund")}
          </Link>
        </p>
      ) : null}

      <p>
        <Link
          href={`/account/tickets/nuevo?tema=purchase&order=${order.id}`}
          className="text-link inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
        >
          {t("support")}
        </Link>
      </p>
    </section>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-4">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
