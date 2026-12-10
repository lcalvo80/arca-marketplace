import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type OrderStatus = Database["public"]["Enums"]["order_status"];

/** Pagos que no llegaron a cobrarse: no salen en «Mis pedidos». */
const ABANDONED = "(failed,expired,canceled)";

/** Se puede volver a intentar el pago desde el pedido (ORD-04). */
export function canRetry(status: OrderStatus): boolean {
  return [
    "pending",
    "requires_action",
    "failed",
    "expired",
    "canceled",
  ].includes(status);
}

export type BuyerOrder = {
  id: string;
  status: OrderStatus;
  amountCents: number;
  taxCents: number;
  currency: "EUR" | "USD";
  createdAt: string;
  waiverAcceptedAt: string | null;
  /** Versiones de los términos y de la política de reembolsos aceptadas (ORD-01). */
  termsVersion: string | null;
  refundsVersion: string | null;
  /** Lo devuelto hasta ahora (SUP-05). */
  refundedCents: number;
  artifact: { title: string; slug: string } | null;
};

const COLUMNS =
  "id, status, amount_cents, tax_cents, currency, created_at, withdrawal_waiver_accepted_at, terms_version, refunds_version, refunded_cents, artifact:artifacts (title, slug)";

type Row = {
  id: string;
  status: OrderStatus;
  amount_cents: number;
  tax_cents: number;
  currency: "EUR" | "USD";
  created_at: string;
  withdrawal_waiver_accepted_at: string | null;
  terms_version: string | null;
  refunds_version: string | null;
  refunded_cents: number;
  artifact: { title: string; slug: string } | null;
};

function toOrder(r: Row): BuyerOrder {
  return {
    id: r.id,
    status: r.status,
    amountCents: r.amount_cents,
    taxCents: r.tax_cents,
    currency: r.currency,
    createdAt: r.created_at,
    waiverAcceptedAt: r.withdrawal_waiver_accepted_at,
    termsVersion: r.terms_version,
    refundsVersion: r.refunds_version,
    refundedCents: r.refunded_cents,
    artifact: r.artifact,
  };
}

/** Pedidos de la persona con sesión (RLS: solo los suyos). Sin los abandonados. */
export async function getMyOrders(userId: string): Promise<BuyerOrder[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("orders")
    .select(COLUMNS)
    .eq("buyer_id", userId)
    .not("status", "in", ABANDONED)
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []).map((r) => toOrder(r as Row));
}

/** Un pedido del comprador, o null si no existe o no es suyo. */
export async function getMyOrder(
  userId: string,
  orderId: string,
): Promise<BuyerOrder | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("orders")
    .select(COLUMNS)
    .eq("id", orderId)
    .eq("buyer_id", userId)
    .maybeSingle();
  return data ? toOrder(data as Row) : null;
}

export type MyRefundRequest =
  Database["public"]["Functions"]["my_refund_requests"]["Returns"][number];

/** Solicitudes de devolución de un pedido propio, de la más reciente a la más antigua. */
export async function getMyRefundRequests(
  orderId: string,
): Promise<MyRefundRequest[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("my_refund_requests", {
    target: orderId,
  });
  return data ?? [];
}

/** Se puede pedir una devolución: pagado (o en disputa) y con algo por devolver. */
export function canRequestRefund(
  order: Pick<BuyerOrder, "status" | "amountCents" | "refundedCents">,
): boolean {
  return (
    (order.status === "paid" || order.status === "disputed") &&
    order.amountCents - order.refundedCents > 0
  );
}
