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
import { localePath } from "@/lib/i18n/redirect";
import { needsStepUp } from "@/lib/auth/step-up";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/supabase/session";

const PATH = "/dashboard/cobros";

/**
 * Los datos de cobro son sensibles (IAM-04): si la cuenta tiene la
 * verificación en dos pasos, hay que pasarla en esta sesión antes de abrir
 * Stripe. Después se vuelve aquí.
 */
async function requireStepUp(): Promise<void> {
  const to = await localePath();
  const supabase = await createClient();
  if (!supabase) return;
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (needsStepUp(data))
    redirect(to(`/account/seguridad?next=${encodeURIComponent(PATH)}`));
}

/**
 * Alta o continuación del alta en Stripe Connect (Accounts v2, panel Express).
 * Stripe pide los datos personales y bancarios en su web: Glivik no los ve ni
 * los guarda (VEN-01).
 */
export async function startPayoutOnboarding(): Promise<void> {
  const to = await localePath();
  const user = await requireUser(PATH, ["creator", "admin"]);
  await requireStepUp();
  const stripe = getStripe();
  const db = createAdminClient();
  if (!stripe || !db) redirect(to(`${PATH}?error=apagado`));
  if (!user.email) redirect(to(`${PATH}?error=stripe`));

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
    redirect(to(`${PATH}?error=stripe`));
  }
  redirect(url);
}

/** Abre el panel de Stripe del creador (ingresos, transferencias y datos bancarios). */
export async function openStripeDashboard(): Promise<void> {
  const to = await localePath();
  const user = await requireUser(PATH, ["creator", "admin"]);
  await requireStepUp();
  const stripe = getStripe();
  const db = createAdminClient();
  if (!stripe || !db) redirect(to(`${PATH}?error=apagado`));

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
    redirect(to(`${PATH}?error=stripe`));
  }
  redirect(to(url ?? PATH));
}
