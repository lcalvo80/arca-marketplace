"use server";

import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";
import { getStripe } from "@/lib/stripe/client";
import {
  dashboardLinkParams,
  onboardingLinkParams,
  recipientAccountParams,
} from "@/lib/stripe/accounts";
import { readStripeAccountId } from "@/lib/stripe/connect";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/session";

const PATH = "/dashboard/cobros";

/**
 * Alta o continuación del alta en Stripe Connect (Accounts v2, panel Express).
 * Stripe pide los datos personales y bancarios en su web: Arca no los ve ni
 * los guarda (VEN-01).
 */
export async function startPayoutOnboarding(): Promise<void> {
  const user = await requireUser(PATH, ["creator", "admin"]);
  const stripe = getStripe();
  const db = createAdminClient();
  if (!stripe || !db) redirect(`${PATH}?error=apagado`);
  if (!user.email) redirect(`${PATH}?error=stripe`);

  let url: string;
  try {
    let accountId = await readStripeAccountId(db, user.id);
    if (!accountId) {
      const account = await stripe.v2.core.accounts.create(
        recipientAccountParams({
          profileId: user.id,
          email: user.email,
          displayName: user.displayName ?? user.username,
        }),
        { idempotencyKey: `cuenta-v2-${user.id}` },
      );
      const { error } = await db.rpc("set_stripe_account", {
        creator: user.id,
        account: account.id,
      });
      if (error) throw new Error(error.message);
      accountId = account.id;
    }
    const link = await stripe.v2.core.accountLinks.create(
      onboardingLinkParams(accountId, {
        refresh: `${siteConfig.url}${PATH}?reintentar=1`,
        return: `${siteConfig.url}${PATH}?vuelta=1`,
      }),
    );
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
    if (accountId) {
      const link = await stripe.v2.core.accountLinks.create(
        dashboardLinkParams(accountId, `${siteConfig.url}${PATH}`),
      );
      url = link.url;
    }
  } catch (e) {
    console.error("Panel de Stripe", e instanceof Error ? e.message : e);
    redirect(`${PATH}?error=stripe`);
  }
  redirect(url ?? PATH);
}
