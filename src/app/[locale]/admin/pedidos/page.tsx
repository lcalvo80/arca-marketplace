import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { AdminPage, Notice, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listOrders } from "@/lib/admin/queries";
import { formatPrice } from "@/lib/format";
import { paymentsEnabled } from "@/lib/stripe/config";
import { requireStaff } from "@/lib/supabase/session";
import { RefundForm } from "./refund-form";

export const metadata: Metadata = {
  title: "Pedidos",
  robots: { index: false },
};

const STATUS = {
  pending: { label: "Pendiente", variant: "outline" },
  paid: { label: "Pagado", variant: "secondary" },
  refunded: { label: "Reembolsado", variant: "destructive" },
  failed: { label: "Fallido", variant: "outline" },
  requires_action: { label: "Falta confirmar", variant: "outline" },
  processing: { label: "En proceso", variant: "outline" },
  expired: { label: "Caducado", variant: "outline" },
  canceled: { label: "Cancelado", variant: "outline" },
  refund_pending: { label: "Reembolso en trámite", variant: "destructive" },
  disputed: { label: "En disputa", variant: "destructive" },
} as const;

export default function OrdersPage({
  searchParams,
}: PageProps<"/[locale]/admin/pedidos">) {
  return (
    <AdminPage
      title="Pedidos"
      description="Últimos pedidos. Un reembolso devuelve el pago completo al comprador, recupera del creador su parte y retira el acceso cuando Stripe lo confirma."
    >
      <Orders searchParams={searchParams} />
    </AdminPage>
  );
}

async function Orders({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/pedidos">, "searchParams">) {
  await requireStaff("/admin/pedidos", "finance");
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const orders = await listOrders(search);
  const payments = paymentsEnabled();
  return (
    <div className="space-y-6">
      <form role="search" className="flex max-w-md gap-2">
        <label htmlFor="q" className="sr-only">
          Buscar por número de pedido, correo, usuario o artefacto
        </label>
        <Input
          id="q"
          name="q"
          defaultValue={search}
          placeholder="Nº de pedido, correo, usuario o artefacto"
        />
        <Button type="submit" variant="outline">
          Buscar
        </Button>
      </form>
      {!payments ? (
        <Notice>
          Los pagos están apagados (faltan las claves de Stripe): los reembolsos
          se activarán con ellos.
        </Notice>
      ) : null}
      {orders.length === 0 ? (
        <EmptyState
          title={search ? "Sin resultados" : "Aún no hay pedidos"}
          description={
            search
              ? "Prueba con otro dato."
              : "Aquí aparecerán las compras y los artefactos conseguidos gratis."
          }
        />
      ) : (
        <ul className="divide-y rounded-2xl border">
          {orders.map((o) => {
            const status = STATUS[o.status];
            const amount = formatPrice(o.amount_cents, o.currency);
            return (
              <li key={o.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/a/${o.artifact_slug}`}
                    className="font-medium hover:underline"
                  >
                    {o.artifact_title}
                  </Link>
                  <span className="font-mono text-sm">{amount}</span>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </div>
                <p className="text-muted-foreground text-xs">
                  {dateTime.format(new Date(o.created_at))} · @
                  {o.buyer_username} ({o.buyer_email}) ·{" "}
                  <span className="font-mono">{o.id}</span>
                  {o.platform_fee_cents > 0
                    ? ` · comisión ${formatPrice(o.platform_fee_cents, o.currency)}`
                    : ""}
                  {o.tax_cents > 0
                    ? ` · IVA ${formatPrice(o.tax_cents, o.currency)}`
                    : ""}
                </p>
                {payments && o.status === "paid" && o.has_payment ? (
                  <RefundForm target={o.id} amount={amount} />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
