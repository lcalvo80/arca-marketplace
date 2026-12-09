import "server-only";
import type Stripe from "stripe";
import type { AdminClient } from "@/lib/supabase/admin";
import { accountReadiness } from "./accounts";

/** Cuenta de cobros (Stripe Connect) del creador, o null si aún no tiene. */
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

/**
 * Copia a la base de datos si la cuenta ya puede recibir transferencias y
 * pagos al banco. Lee la configuración «recipient» de Accounts v2, que también
 * vale para las cuentas creadas con la API antigua (VEN-01).
 */
export async function syncStripeAccount(
  db: AdminClient,
  stripe: Stripe,
  accountId: string,
) {
  const account = await stripe.v2.core.accounts.retrieve(accountId, {
    include: ["configuration.recipient"],
  });
  const ready = accountReadiness(account);
  const { error } = await db.rpc("stripe_account_updated", {
    account: account.id,
    charges: ready.transfers,
    payouts: ready.payouts,
  });
  if (error) throw new Error(`Actualizar cuenta de cobros: ${error.message}`);
}
