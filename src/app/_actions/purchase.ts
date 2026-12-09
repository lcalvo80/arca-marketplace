"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { loginPath } from "@/lib/auth/access";
import { isUuid } from "@/lib/creator/paths";
import { toLocale } from "@/lib/i18n/locale";
import { checkoutSessionParams } from "@/lib/stripe/checkout";
import { getStripe } from "@/lib/stripe/client";
import { checkoutEnabled, readStripeConfig } from "@/lib/stripe/config";
import { EVENTS } from "@/lib/observability/events";
import { reportError } from "@/lib/observability/report";
import { trackServer } from "@/lib/observability/server-events";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/*
 * Conseguir y comprar artefactos. «Conseguir gratis» actúa con la sesión del
 * usuario; la compra crea el pedido con la clave de servidor (los usuarios no
 * pueden escribir pedidos) y abre Stripe Checkout.
 */

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function readTarget(formData: FormData) {
  const artifactId = String(formData.get("artifactId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  if (!isUuid(artifactId) || !SLUG.test(slug)) return null;
  return { artifactId, slug };
}

async function signedIn(next: string) {
  const supabase = await createClient();
  if (!supabase) redirect("/login?error=config");
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect(loginPath(next));
  return {
    supabase,
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
  };
}

/** «Conseguir gratis»: acceso directo (requiere sesión). */
export async function claimFree(formData: FormData): Promise<void> {
  const target = readTarget(formData);
  if (!target) redirect("/explore");
  const { supabase } = await signedIn(`/a/${target.slug}`);
  const { error } = await supabase.rpc("claim_free_artifact", {
    target: target.artifactId,
  });
  redirect(`/a/${target.slug}?${error ? "error=gratis" : "conseguido=1"}`);
}

export type CheckoutState = { error: string } | null;

const KNOWN_ERRORS = new Set(["22023", "23505", "P0002"]);

/** Comprar: crea el pedido pendiente y redirige a Stripe Checkout. */
export async function startCheckout(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const t = await getTranslations("checkout");
  const target = readTarget(formData);
  if (!target) return { error: t("errNotFound") };
  const { userId, email } = await signedIn(`/comprar/${target.slug}`);

  if (formData.get("waiver") !== "on") {
    return { error: t("errWaiver") };
  }
  if (!(await limitByUser(RATE_LIMITS.checkout, userId))) {
    const common = await getTranslations("common");
    return { error: common("tooMany") };
  }
  const config = readStripeConfig();
  const stripe = getStripe();
  const db = createAdminClient();
  if (!config || !checkoutEnabled() || !stripe || !db) {
    return { error: t("errClosed") };
  }

  const { data: order, error } = await db
    .rpc("create_checkout_order", {
      buyer: userId,
      target: target.artifactId,
      waiver_accepted: true,
    })
    .single();
  if (error || !order) {
    return {
      error:
        error && KNOWN_ERRORS.has(error.code) ? error.message : t("errPrepare"),
    };
  }

  let url: string | null = null;
  try {
    const session = await stripe.checkout.sessions.create(
      checkoutSessionParams(
        {
          orderId: order.order_id,
          buyerId: userId,
          buyerEmail: email,
          amountCents: order.amount_cents,
          currency: order.currency,
          feeCents: order.fee_cents,
          destination: order.destination,
          title: order.title,
          tagline: order.tagline,
          slug: order.slug,
        },
        {
          siteUrl: siteConfig.url,
          automaticTax: config.automaticTax,
          invoices: config.invoices,
          locale: toLocale(await getLocale()),
        },
      ),
      { idempotencyKey: `checkout-${order.order_id}` },
    );
    url = session.url;
  } catch (e) {
    await reportError(e, "stripe-checkout", { order_id: order.order_id });
  }
  if (!url) {
    await db.rpc("stripe_checkout_expired", { target: order.order_id });
    return { error: t("errOpen") };
  }
  after(() =>
    trackServer(EVENTS.checkoutStarted, {
      artifact: order.slug,
      amount_cents: order.amount_cents,
      currency: order.currency,
    }),
  );
  redirect(url);
}
