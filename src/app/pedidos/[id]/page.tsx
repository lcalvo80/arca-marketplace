import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { PriceTag } from "@/components/marketplace/price-tag";
import { Button } from "@/components/ui/button";
import { isUuid } from "@/lib/creator/paths";
import { getMyOrder, ORDER_STATUS_LABELS } from "@/lib/purchase/orders";
import { requireUser } from "@/lib/supabase/session";

export const metadata: Metadata = { title: "Pedido", robots: { index: false } };

const dateTime = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "long",
  timeStyle: "short",
});

export default function OrderPage({
  params,
  searchParams,
}: PageProps<"/pedidos/[id]">) {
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
}: Pick<PageProps<"/pedidos/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const user = await requireUser(`/pedidos/${id}`);
  if (!isUuid(id)) notFound();
  const order = await getMyOrder(user.id, id);
  if (!order) notFound();
  const justPaid = (await searchParams).pagado === "1";

  return (
    <section className="mx-auto max-w-lg space-y-8">
      <header className="space-y-2">
        <p className="text-muted-foreground text-sm">
          <Link href="/pedidos" className="underline-offset-4 hover:underline">
            ← Mis pedidos
          </Link>
        </p>
        <h1 className="text-4xl font-semibold">
          {order.status === "paid" && justPaid
            ? "¡Gracias por tu compra!"
            : "Pedido"}
        </h1>
      </header>

      {order.status === "pending" ? (
        <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
          {justPaid
            ? "Estamos confirmando el pago con Stripe. Suele tardar unos segundos: recarga la página."
            : "Este pago no se ha completado."}
        </p>
      ) : null}

      <dl className="bg-card shadow-soft divide-y rounded-2xl border">
        <Row label="Artefacto">
          {order.artifact ? (
            <Link
              href={`/a/${order.artifact.slug}`}
              className="text-link underline-offset-4 hover:underline"
            >
              {order.artifact.title}
            </Link>
          ) : (
            "Artefacto retirado"
          )}
        </Row>
        <Row label="Estado">{ORDER_STATUS_LABELS[order.status]}</Row>
        <Row label="Fecha">{dateTime.format(new Date(order.createdAt))}</Row>
        <Row label="Total (IVA incluido)">
          <PriceTag amountCents={order.amountCents} currency={order.currency} />
        </Row>
        {order.taxCents > 0 ? (
          <Row label="De ello, IVA">
            <PriceTag amountCents={order.taxCents} currency={order.currency} />
          </Row>
        ) : null}
        <Row label="Número de pedido">
          <span className="font-mono text-xs break-all">{order.id}</span>
        </Row>
      </dl>

      {order.waiverAcceptedAt ? (
        <p className="text-muted-foreground text-sm">
          Solicitaste acceso inmediato al contenido digital y aceptaste la
          pérdida del derecho de desistimiento el{" "}
          {dateTime.format(new Date(order.waiverAcceptedAt))}. Si el artefacto
          no funciona por un fallo técnico que no podamos resolver, te
          devolvemos el dinero. Stripe te envía el recibo por correo.
        </p>
      ) : null}

      {order.status === "paid" ? (
        <Button asChild size="lg">
          <Link href="/library">Ir a mi biblioteca</Link>
        </Button>
      ) : null}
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
