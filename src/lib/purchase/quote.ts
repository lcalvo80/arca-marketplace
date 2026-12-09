import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";

type Enums = Database["public"]["Enums"];

/** Precio congelado 15 minutos por el servidor (ORD-02). */
export type CheckoutQuote = {
  quoteId: string;
  amountCents: number;
  currency: Enums["currency_code"];
  license: Enums["license_type"];
  version: string | null;
  expiresAt: string;
  /** Pago ya abierto (otra pestaña o un pago diferido): se continúa ese. */
  openOrderId: string | null;
};

/**
 * Cotiza la compra con la clave de servidor. Devuelve null si no se puede
 * comprar (no está a la venta, es suyo o ya lo tiene): la página lo explica.
 */
export async function createCheckoutQuote(
  buyerId: string,
  artifactId: string,
): Promise<CheckoutQuote | null> {
  const db = createAdminClient();
  if (!db) return null;
  const { data, error } = await db
    .rpc("create_checkout_quote", { buyer: buyerId, target: artifactId })
    .single();
  if (error || !data) return null;
  return {
    quoteId: data.quote_id,
    amountCents: data.amount_cents,
    currency: data.currency,
    license: data.license,
    version: data.version,
    expiresAt: data.expires_at,
    openOrderId: data.open_order_id,
  };
}
