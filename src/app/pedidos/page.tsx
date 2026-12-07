import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { PriceTag } from "@/components/marketplace/price-tag";
import { getMyOrders, ORDER_STATUS_LABELS } from "@/lib/purchase/orders";
import { requireUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Mis pedidos",
  robots: { index: false },
};

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" });

export default function OrdersPage() {
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">Mis pedidos</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Orders />
      </Suspense>
    </PageShell>
  );
}

async function Orders() {
  const user = await requireUser("/pedidos");
  const orders = await getMyOrders(user.id);
  if (orders.length === 0) {
    return (
      <EmptyState
        title="Aún no tienes pedidos"
        description="Cuando compres un artefacto, aquí tendrás el pedido y su recibo."
      />
    );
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
                {o.artifact?.title ?? "Artefacto retirado"}
              </span>
              <span className="text-muted-foreground text-sm">
                {date.format(new Date(o.createdAt))} ·{" "}
                {ORDER_STATUS_LABELS[o.status]}
              </span>
            </span>
            <PriceTag amountCents={o.amountCents} currency={o.currency} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
