import { describe, expect, it } from "vitest";
import {
  CHECKOUT_TTL_SECONDS,
  checkoutSessionParams,
  type CheckoutOrder,
} from "./checkout";

const order: CheckoutOrder = {
  orderId: "11111111-1111-4111-8111-111111111111",
  buyerId: "22222222-2222-4222-8222-222222222222",
  buyerEmail: "ana@example.com",
  amountCents: 900,
  currency: "EUR",
  feeCents: 135,
  destination: "acct_123",
  title: "Panel de gastos",
  tagline: "Controla tus gastos",
  slug: "panel-de-gastos",
};
const now = new Date("2026-12-07T10:00:00Z");
const BRAND = "https://glivik.test/brand/";

describe("checkoutSessionParams", () => {
  it("la página de pago lleva la marca de Glivik: logo, icono, colores y letra", () => {
    const p = checkoutSessionParams(order, {
      siteUrl: "https://glivik.test",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      now,
    });
    expect(p.branding_settings).toEqual({
      display_name: "Glivik",
      background_color: "#fafaf7",
      button_color: "#0b0b0f",
      font_family: "inter",
      border_style: "rounded",
      icon: { type: "url", url: "https://glivik.test/brand/icon-512.png" },
      logo: {
        type: "url",
        url: "https://glivik.test/brand/logo-horizontal-light-1024.png",
      },
    });
    expect(p.custom_text).toEqual({
      submit: {
        message:
          "Pagas a Glivik. Tendrás el acceso en tu biblioteca nada más pagar.",
      },
    });
  });

  it("enseña la portada del producto solo si es una dirección https", () => {
    const opts = {
      siteUrl: "https://glivik.test",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      now,
    };
    const cover =
      "https://x.supabase.co/storage/v1/object/public/artifact-media/a/portada.png";
    const conPortada = checkoutSessionParams(
      { ...order, coverUrl: cover },
      opts,
    );
    expect(
      conPortada.line_items?.[0]?.price_data?.product_data?.images,
    ).toEqual([cover]);
    for (const coverUrl of [null, "http://127.0.0.1:54321/portada.png"]) {
      const p = checkoutSessionParams({ ...order, coverUrl }, opts);
      expect(p.line_items?.[0]?.price_data?.product_data).not.toHaveProperty(
        "images",
      );
    }
  });

  it("cobra el precio con IVA incluido y transfiere al creador menos la comisión", () => {
    const p = checkoutSessionParams(order, {
      siteUrl: "https://glivik.test/",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      now,
    });
    expect(p.mode).toBe("payment");
    expect(p.line_items?.[0]?.price_data).toMatchObject({
      currency: "eur",
      unit_amount: 900,
      tax_behavior: "inclusive",
      product_data: {
        name: "Panel de gastos",
        description: "Controla tus gastos",
      },
    });
    expect(p.payment_intent_data).toMatchObject({
      application_fee_amount: 135,
      transfer_data: { destination: "acct_123" },
      metadata: { order_id: order.orderId },
    });
    expect(p.metadata).toEqual({
      order_id: order.orderId,
      buyer_id: order.buyerId,
    });
    expect(p.client_reference_id).toBe(order.orderId);
    expect(p.customer_email).toBe("ana@example.com");
  });

  it("marca el pago con el ámbito del entorno, si lo hay", () => {
    const p = checkoutSessionParams(order, {
      siteUrl: "https://glivik.test",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      now,
      scope: "e2e",
    });
    expect(p.metadata).toEqual({
      order_id: order.orderId,
      buyer_id: order.buyerId,
      scope: "e2e",
    });
    expect(p.payment_intent_data?.metadata).toEqual(p.metadata);
  });

  it("vuelve a la página de pedido o al artefacto, en español por defecto", () => {
    const p = checkoutSessionParams(order, {
      siteUrl: "https://glivik.test/",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      now,
    });
    expect(p.locale).toBe("es");
    expect(p.success_url).toBe(
      `https://glivik.test/es/pedidos/${order.orderId}?pagado=1`,
    );
    expect(p.cancel_url).toBe(
      "https://glivik.test/es/a/panel-de-gastos?pago=cancelado",
    );
    expect(p.expires_at).toBe(now.getTime() / 1000 + CHECKOUT_TTL_SECONDS);
  });

  it("en inglés, Stripe y las URL de vuelta van en inglés", () => {
    const p = checkoutSessionParams(order, {
      siteUrl: "https://glivik.test",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      locale: "en",
      now,
    });
    expect(p.locale).toBe("en");
    expect(p.custom_text).toEqual({
      submit: {
        message:
          "You are paying Glivik. Your access appears in your library right after payment.",
      },
    });
    expect(p.success_url).toBe(
      `https://glivik.test/en/pedidos/${order.orderId}?pagado=1`,
    );
    expect(p.cancel_url).toBe(
      "https://glivik.test/en/a/panel-de-gastos?pago=cancelado",
    );
  });

  it("con Stripe Tax pide dirección y NIF opcional", () => {
    const off = checkoutSessionParams(order, {
      siteUrl: "https://glivik.test",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      now,
    });
    expect(off.automatic_tax).toEqual({ enabled: false });
    expect(off.tax_id_collection).toBeUndefined();
    const on = checkoutSessionParams(order, {
      siteUrl: "https://glivik.test",
      brandAssetsUrl: BRAND,
      automaticTax: true,
      now,
    });
    expect(on.automatic_tax).toEqual({ enabled: true });
    expect(on.tax_id_collection).toEqual({ enabled: true });
    expect(on.billing_address_collection).toBe("required");
    expect(on.customer_creation).toBe("always");
  });

  it("facturas solo con su interruptor, y etiqueta del flujo siempre (PAY-06)", () => {
    const off = checkoutSessionParams(order, {
      siteUrl: "https://glivik.test",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      now,
    });
    expect(off.invoice_creation).toBeUndefined();
    expect(off.customer_creation).toBe("if_required");
    expect(off.integration_identifier).toMatch(/-[a-z]{8}$/);
    expect(off).not.toHaveProperty("payment_method_types");
    const on = checkoutSessionParams(order, {
      siteUrl: "https://glivik.test",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      invoices: true,
      now,
    });
    expect(on.invoice_creation).toEqual({
      enabled: true,
      invoice_data: {
        metadata: on.metadata,
        footer: "Glivik · Artefactos de IA, listos para usar.",
      },
    });
    expect(on.customer_creation).toBe("always");
  });

  it("sin comisión (Creador Fundador) no envía application_fee_amount", () => {
    const p = checkoutSessionParams(
      { ...order, feeCents: 0 },
      {
        siteUrl: "https://glivik.test",
        brandAssetsUrl: BRAND,
        automaticTax: false,
        now,
      },
    );
    expect(p.payment_intent_data).not.toHaveProperty("application_fee_amount");
  });

  it("rechaza importes o comisiones imposibles", () => {
    const opts = {
      siteUrl: "https://glivik.test",
      brandAssetsUrl: BRAND,
      automaticTax: false,
      now,
    };
    expect(() =>
      checkoutSessionParams({ ...order, amountCents: 0 }, opts),
    ).toThrow(RangeError);
    expect(() =>
      checkoutSessionParams({ ...order, amountCents: 9.5 }, opts),
    ).toThrow(RangeError);
    expect(() =>
      checkoutSessionParams({ ...order, feeCents: 901 }, opts),
    ).toThrow(RangeError);
  });
});
