"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { loginPath } from "@/lib/auth/access";
import { isUuid } from "@/lib/creator/paths";
import { storageUrl } from "@/lib/catalog/storage";
import { legalVersion } from "@/lib/legal/documents";
import { toLocale } from "@/lib/i18n/locale";
import { checkoutSessionParams } from "@/lib/stripe/checkout";
import { getStripe } from "@/lib/stripe/client";
import { checkoutEnabled, readStripeConfig } from "@/lib/stripe/config";
import { EVENTS } from "@/lib/observability/events";
import { reportError } from "@/lib/observability/report";
import { trackServer } from "@/lib/observability/server-events";
import { localePath } from "@/lib/i18n/redirect";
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
  const to = await localePath();
  const supabase = await createClient();
  if (!supabase) redirect(to("/login?error=config"));
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect(to(loginPath(next)));
  return {
    supabase,
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
  };
}

/** «Conseguir gratis»: acceso directo (requiere sesión). */
export async function claimFree(formData: FormData): Promise<void> {
  const to = await localePath();
  const target = readTarget(formData);
  if (!target) redirect(to("/explore"));
  const { supabase } = await signedIn(`/a/${target.slug}`);
  const { error } = await supabase.rpc("claim_free_artifact", {
    target: target.artifactId,
  });
  redirect(to(`/a/${target.slug}?${error ? "error=gratis" : "conseguido=1"}`));
}

/** `requote`: el precio caducó o cambió; la página vuelve a cotizar. */
export type CheckoutState = { error: string; requote?: boolean } | null;

const KNOWN_ERRORS = new Set(["22023", "23505", "P0001", "P0002"]);

/** Una sesión de pago guardada se reutiliza si le queda al menos un minuto. */
const REUSE_MARGIN_MS = 60_000;

/**
 * Comprar (ORD-01, ORD-02): crea el pedido desde la cotización del servidor,
 * guarda las versiones de los textos aceptados y redirige a Stripe Checkout.
 * Pulsar dos veces o desde otra pestaña devuelve el mismo pedido y la misma
 * sesión de pago: no hay doble cargo.
 */
export async function startCheckout(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const t = await getTranslations("checkout");
  const target = readTarget(formData);
  if (!target) return { error: t("errNotFound") };
  const { supabase, userId, email } = await signedIn(`/comprar/${target.slug}`);
  const quoteId = String(formData.get("quoteId") ?? "");
  if (!isUuid(quoteId)) return { error: t("errExpired"), requote: true };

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
  // Ventas detenidas o piloto cerrado (GTM-05): tampoco se retoma una sesión de
  // pago. Si no se puede comprobar, no se cobra.
  const { data: gate } = await supabase.rpc("my_purchase_gate", { paid: true });
  if (gate !== "open") {
    return {
      error:
        gate === "paused"
          ? t("paused")
          : gate === "invite"
            ? t("invite")
            : t("errPrepare"),
    };
  }

  const [{ data: order, error }, { data: media }] = await Promise.all([
    db
      .rpc("create_checkout_order", {
        buyer: userId,
        quote: quoteId,
        waiver_accepted: true,
        terms: legalVersion("terminos"),
        refunds: legalVersion("reembolsos"),
      })
      .single(),
    // Portada para la página de pago; si no hay o falla, Stripe va sin imagen.
    db
      .from("artifacts")
      .select("cover_path")
      .eq("id", target.artifactId)
      .maybeSingle(),
  ]);
  if (error || !order) {
    if (error?.code === "P0001") {
      return { error: t("errExpired"), requote: true };
    }
    return {
      error:
        error && KNOWN_ERRORS.has(error.code) ? error.message : t("errPrepare"),
    };
  }

  // Doble clic u otra pestaña: se continúa la sesión de pago ya abierta.
  if (
    order.checkout_url &&
    order.checkout_expires_at &&
    Date.parse(order.checkout_expires_at) - Date.now() > REUSE_MARGIN_MS
  ) {
    redirect(order.checkout_url);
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
          coverUrl: storageUrl("artifact-media", media?.cover_path),
        },
        {
          siteUrl: siteConfig.url,
          brandAssetsUrl: siteConfig.brandAssetsUrl,
          automaticTax: config.automaticTax,
          invoices: config.invoices,
          scope: config.eventScope,
          locale: toLocale(await getLocale()),
        },
      ),
      { idempotencyKey: `checkout-${order.order_id}` },
    );
    url = session.url;
    if (url) {
      const { error: attachError } = await db.rpc("attach_checkout_session", {
        target: order.order_id,
        session_id: session.id,
        url,
        expires: new Date(session.expires_at * 1000).toISOString(),
      });
      // Sin guardarla se puede pagar igual: solo se pierde la reutilización.
      if (attachError) {
        await reportError(attachError, "stripe-checkout-attach", {
          order_id: order.order_id,
        });
      }
    }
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
