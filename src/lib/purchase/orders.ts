import "server-only";
import { createClient } from "@/lib/supabase/server";

export type OrderStatus = "pending" | "paid" | "refunded" | "failed";

export type BuyerOrder = {
  id: string;
  status: OrderStatus;
  amountCents: number;
  taxCents: number;
  currency: "EUR" | "USD";
  createdAt: string;
  waiverAcceptedAt: string | null;
  artifact: { title: string; slug: string } | null;
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente de pago",
  paid: "Pagado",
  refunded: "Reembolsado",
  failed: "No completado",
};

const COLUMNS =
  "id, status, amount_cents, tax_cents, currency, created_at, withdrawal_waiver_accepted_at, artifact:artifacts (title, slug)";

type Row = {
  id: string;
  status: OrderStatus;
  amount_cents: number;
  tax_cents: number;
  currency: "EUR" | "USD";
  created_at: string;
  withdrawal_waiver_accepted_at: string | null;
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
    .neq("status", "failed")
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
