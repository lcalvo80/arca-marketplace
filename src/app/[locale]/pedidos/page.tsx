import { toLocale } from "@/lib/i18n/locale";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { PriceTag } from "@/components/marketplace/price-tag";
import { getMyOrders } from "@/lib/purchase/orders";
import { requireUser } from "@/lib/supabase/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/pedidos">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "orders",
  });
  return { title: t("title"), robots: { index: false } };
}

export default async function OrdersPage() {
  const t = await getTranslations("orders");
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">{t("title")}</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Orders />
      </Suspense>
    </PageShell>
  );
}

async function Orders() {
  const user = await requireUser("/pedidos");
  const orders = await getMyOrders(user.id);
  const t = await getTranslations("orders");
  const status = await getTranslations("orderStatus");
  const format = await getFormatter();
  if (orders.length === 0) {
    return <EmptyState title={t("emptyTitle")} description={t("emptyText")} />;
  }
  return (
    <ul className="divide-y rounded-2xl border">
      {orders.map((o) => (
        <li key={o.id}>
          <Link
            href={`/pedidos/${o.id}`}
            className="hover:bg-muted/50 flex min-h-16 flex-wrap items-center justify-between gap-3 p-4"
          >
            <span className="min-w-0">
              <span className="block font-medium">
                {o.artifact?.title ?? t("withdrawn")}
              </span>
              <span className="text-muted-foreground text-sm">
                {format.dateTime(new Date(o.createdAt), {
                  dateStyle: "medium",
                })}{" "}
                · {status(o.status)}
              </span>
            </span>
            <PriceTag amountCents={o.amountCents} currency={o.currency} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
