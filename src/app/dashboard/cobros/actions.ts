"use server";

import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";
import { getStripe } from "@/lib/stripe/client";
import { readStripeAccountId } from "@/lib/stripe/connect";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/session";

const PATH = "/dashboard/cobros";

/**
 * Alta o continuación del alta en Stripe Connect (Express). Stripe pide los
 * datos personales y bancarios en su web: Arca no los ve ni los guarda.
 */
export async function startPayoutOnboarding(): Promise<void> {
  const user = await requireUser(PATH, ["creator", "admin"]);
  const stripe = getStripe();
  const db = createAdminClient();
  if (!stripe || !db) redirect(`${PATH}?error=apagado`);

  let url: string;
  try {
    let accountId = await readStripeAccountId(db, user.id);
    if (!accountId) {
      const account = await stripe.accounts.create(
        {
          type: "express",
          email: user.email ?? undefined,
          capabilities: {
            card_payments: { requested: true },
            transfers: { requested: true },
          },
          business_profile: {
            product_description: "Venta de artefactos digitales en Arca",
          },
          metadata: { profile_id: user.id },
        },
        { idempotencyKey: `cuenta-${user.id}` },
      );
      const { error } = await db.rpc("set_stripe_account", {
        creator: user.id,
        account: account.id,
      });
      if (error) throw new Error(error.message);
      accountId = account.id;
    }
    const link = await stripe.accountLinks.create({
      account: accountId,
      type: "account_onboarding",
      refresh_url: `${siteConfig.url}${PATH}?reintentar=1`,
      return_url: `${siteConfig.url}${PATH}?vuelta=1`,
    });
    url = link.url;
  } catch (e) {
    console.error("Alta de cobros", e instanceof Error ? e.message : e);
    redirect(`${PATH}?error=stripe`);
  }
  redirect(url);
}

/** Abre el panel de Stripe del creador (ingresos, transferencias y datos bancarios). */
export async function openStripeDashboard(): Promise<void> {
  const user = await requireUser(PATH, ["creator", "admin"]);
  const stripe = getStripe();
  const db = createAdminClient();
  if (!stripe || !db) redirect(`${PATH}?error=apagado`);

  let url: string | null = null;
  try {
    const accountId = await readStripeAccountId(db, user.id);
    if (accountId) url = (await stripe.accounts.createLoginLink(accountId)).url;
  } catch (e) {
    console.error("Panel de Stripe", e instanceof Error ? e.message : e);
    redirect(`${PATH}?error=stripe`);
  }
  redirect(url ?? PATH);
}
