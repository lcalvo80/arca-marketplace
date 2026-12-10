import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { Link } from "@/i18n/navigation";
import { isUuid } from "@/lib/creator/paths";
import { toLocale } from "@/lib/i18n/locale";
import {
  canRequestRefund,
  getMyOrder,
  getMyRefundRequests,
} from "@/lib/purchase/orders";
import { isRefundOpen } from "@/lib/purchase/refunds";
import { requireUser } from "@/lib/supabase/session";
import { RefundRequestForm, type Withdrawal } from "./refund-request-form";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/pedidos/[id]/devolucion">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "refunds",
  });
  return { title: t("title"), robots: { index: false } };
}

/** Pedir una devolución de un pedido (SUP-04). */
export default function RefundRequestPage({
  params,
}: PageProps<"/[locale]/pedidos/[id]/devolucion">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Request params={params} />
      </Suspense>
    </PageShell>
  );
}

const WITHDRAWAL_DAYS = 14;

async function Request({
  params,
}: Pick<PageProps<"/[locale]/pedidos/[id]/devolucion">, "params">) {
  const { id } = await params;
  const user = await requireUser(`/pedidos/${id}/devolucion`);
  if (!isUuid(id)) notFound();
  const [order, requests] = await Promise.all([
    getMyOrder(user.id, id),
    getMyRefundRequests(id),
  ]);
  if (!order) notFound();
  const t = await getTranslations("refunds");
  const inProgress = requests.some((r) => isRefundOpen(r.status));
  const withdrawal: Withdrawal = order.waiverAcceptedAt
    ? "waived"
    : new Date().getTime() - new Date(order.createdAt).getTime() <
        WITHDRAWAL_DAYS * 86_400_000
      ? "ok"
      : "late";

  return (
    <section className="mx-auto max-w-lg space-y-8">
      <header className="space-y-2">
        <p className="text-muted-foreground text-sm">
          <Link
            href={`/pedidos/${id}`}
            className="underline-offset-4 hover:underline"
          >
            {t("back")}
          </Link>
        </p>
        <h1 className="text-4xl font-semibold">{t("title")}</h1>
        {order.artifact ? (
          <p className="text-muted-foreground">
            {t("lead", { title: order.artifact.title })}
          </p>
        ) : null}
      </header>
      {inProgress ? (
        <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
          {t("inProgress")}
        </p>
      ) : !canRequestRefund(order) ? (
        <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
          {t("notAvailable")}
        </p>
      ) : (
        <RefundRequestForm orderId={id} withdrawal={withdrawal} />
      )}
    </section>
  );
}
