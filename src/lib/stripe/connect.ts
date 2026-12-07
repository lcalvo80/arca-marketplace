import "server-only";
import type Stripe from "stripe";
import type { AdminClient } from "@/lib/supabase/admin";

/** Cuenta de cobros (Stripe Connect Express) del creador, o null si aún no tiene. */
export async function readStripeAccountId(
  db: AdminClient,
  userId: string,
): Promise<string | null> {
  const { data, error } = await db
    .from("profiles")
    .select("stripe_account_id")
    .eq("id", userId)
    .single();
  if (error) throw new Error(`Leer cuenta de cobros: ${error.message}`);
  return data.stripe_account_id;
}

/** Copia a la base de datos si la cuenta ya puede cobrar y recibir transferencias. */
export async function syncStripeAccount(
  db: AdminClient,
  stripe: Stripe,
  accountId: string,
) {
  const account = await stripe.accounts.retrieve(accountId);
  const { error } = await db.rpc("stripe_account_updated", {
    account: account.id,
    charges: account.charges_enabled === true,
    payouts: account.payouts_enabled === true,
  });
  if (error) throw new Error(`Actualizar cuenta de cobros: ${error.message}`);
}
