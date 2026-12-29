import type Stripe from "stripe";
import { DEFAULT_LOCALE, withLocale, type Locale } from "@/lib/i18n/locale";

/** Pedido ya creado en la base de datos (create_checkout_order). */
export type CheckoutOrder = {
  orderId: string;
  buyerId: string;
  buyerEmail: string | null;
  amountCents: number;
  currency: "EUR" | "USD";
  feeCents: number;
  destination: string;
  title: string;
  tagline: string | null;
  slug: string;
  /** Portada pública del producto (solo https: Stripe no carga otras). */
  coverUrl?: string | null;
};

/** Etiqueta de este flujo de pago en el panel de Stripe (8 letras al final). */
export const CHECKOUT_INTEGRATION_ID = "glivik-checkout-ficha-qzmvtrkp";

/**
 * Marca de Glivik en la página de pago de Stripe, igual que la cabecera de la
 * web: logo claro (piezas lagoon y letras ink), icono de app, fondo «paper»,
 * botón «ink» (el verde «signal» no se usa sobre fondo claro), letra Inter y
 * esquinas redondeadas. `assetsUrl` es la carpeta pública `/brand`: Stripe
 * descarga las imágenes de ahí; si no puede, las omite sin fallar el pago.
 */
export function checkoutBranding(
  assetsUrl: string,
): Stripe.Checkout.SessionCreateParams.BrandingSettings {
  const base = assetsUrl.replace(/\/$/, "");
  return {
    display_name: "Glivik",
    background_color: "#fafaf7",
    button_color: "#0b0b0f",
    font_family: "inter",
    border_style: "rounded",
    icon: { type: "url", url: `${base}/icon-512.png` },
    logo: { type: "url", url: `${base}/logo-horizontal-light-1024.png` },
  };
}

/** Textos de Glivik dentro de la página de pago y en la factura. */
const CHECKOUT_COPY: Record<Locale, { submit: string; invoiceFooter: string }> =
  {
    es: {
      submit:
        "Pagas a Glivik. Tendrás el acceso en tu biblioteca nada más pagar.",
      invoiceFooter: "Glivik · Artefactos de IA, listos para usar.",
    },
    en: {
      submit:
        "You are paying Glivik. Your access appears in your library right after payment.",
      invoiceFooter: "Glivik · Ready-made AI artifacts.",
    },
  };

/** Caduca la sesión de pago a los 30 minutos (el mínimo de Stripe). */
export const CHECKOUT_TTL_SECONDS = 30 * 60;

/**
 * Parámetros de Stripe Checkout para un pedido. Cargo con destino (destination
 * charge): Stripe cobra, la plataforma se queda la comisión y transfiere el
 * resto al creador. Los precios llevan el IVA incluido. Ver ADR 0005.
 */
export function checkoutSessionParams(
  order: CheckoutOrder,
  options: {
    siteUrl: string;
    /** Carpeta pública con las imágenes de marca (ver `resolveBrandAssetsUrl`). */
    brandAssetsUrl: string;
    automaticTax: boolean;
    /** Factura en PDF de la compra (PAY-06; apagada hasta decidir D03). */
    invoices?: boolean;
    /** Idioma de la página de pago y de las URL de vuelta. */
    locale?: Locale;
    now?: Date;
    /** Ámbito del entorno (ver `StripeConfig.eventScope`); sin él, no se marca. */
    scope?: string | null;
  },
): Stripe.Checkout.SessionCreateParams {
  if (!Number.isInteger(order.amountCents) || order.amountCents <= 0) {
    throw new RangeError("El importe debe ser un entero positivo en céntimos");
  }
  if (
    !Number.isInteger(order.feeCents) ||
    order.feeCents < 0 ||
    order.feeCents > order.amountCents
  ) {
    throw new RangeError("La comisión no es válida");
  }
  const site = options.siteUrl.replace(/\/$/, "");
  const now = options.now ?? new Date();
  const locale = options.locale ?? DEFAULT_LOCALE;
  const copy = CHECKOUT_COPY[locale];
  const cover = order.coverUrl?.startsWith("https://") ? order.coverUrl : null;
  const metadata = {
    order_id: order.orderId,
    buyer_id: order.buyerId,
    ...(options.scope ? { scope: options.scope } : {}),
  };

  return {
    mode: "payment",
    integration_identifier: CHECKOUT_INTEGRATION_ID,
    branding_settings: checkoutBranding(options.brandAssetsUrl),
    custom_text: { submit: { message: copy.submit } },
    client_reference_id: order.orderId,
    customer_email: order.buyerEmail ?? undefined,
    // Para guardar el NIF de empresa, Stripe necesita crear el cliente.
    customer_creation:
      options.automaticTax || options.invoices ? "always" : "if_required",
    locale,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: order.currency.toLowerCase(),
          unit_amount: order.amountCents,
          tax_behavior: "inclusive",
          product_data: {
            name: order.title,
            ...(order.tagline ? { description: order.tagline } : {}),
            ...(cover ? { images: [cover] } : {}),
            metadata: { slug: order.slug },
          },
        },
      },
    ],
    payment_intent_data: {
      ...(order.feeCents > 0 ? { application_fee_amount: order.feeCents } : {}),
      transfer_data: { destination: order.destination },
      metadata,
    },
    automatic_tax: { enabled: options.automaticTax },
    ...(options.invoices
      ? {
          invoice_creation: {
            enabled: true,
            invoice_data: { metadata, footer: copy.invoiceFooter },
          },
        }
      : {}),
    ...(options.automaticTax
      ? {
          tax_id_collection: { enabled: true },
          billing_address_collection: "required" as const,
        }
      : {}),
    metadata,
    expires_at: Math.floor(now.getTime() / 1000) + CHECKOUT_TTL_SECONDS,
    success_url: `${site}${withLocale(locale, `/pedidos/${order.orderId}`)}?pagado=1`,
    cancel_url: `${site}${withLocale(locale, `/a/${order.slug}`)}?pago=cancelado`,
  };
}
