import { describe, expect, it } from "vitest";
import { checkoutEnabled, paymentsEnabled, readStripeConfig } from "./config";

const full = {
  STRIPE_SECRET_KEY: "sk_test_abc",
  STRIPE_WEBHOOK_SECRET: "whsec_abc",
  SUPABASE_SECRET_KEY: "sb_secret_abc",
};

describe("readStripeConfig", () => {
  it("sin claves, los pagos están apagados", () => {
    expect(readStripeConfig({})).toBeNull();
    expect(paymentsEnabled({})).toBe(false);
  });

  it("exige las tres claves", () => {
    expect(readStripeConfig({ ...full, SUPABASE_SECRET_KEY: "" })).toBeNull();
    expect(
      readStripeConfig({ ...full, STRIPE_WEBHOOK_SECRET: " " }),
    ).toBeNull();
    expect(paymentsEnabled(full)).toBe(true);
  });

  it("rechaza claves con formato equivocado", () => {
    expect(
      readStripeConfig({ ...full, STRIPE_SECRET_KEY: "pk_test_abc" }),
    ).toBeNull();
    expect(
      readStripeConfig({ ...full, STRIPE_WEBHOOK_SECRET: "abc" }),
    ).toBeNull();
  });

  it("añade el secreto de Connect y Stripe Tax si están", () => {
    expect(readStripeConfig(full)).toEqual({
      secretKey: "sk_test_abc",
      webhookSecrets: ["whsec_abc"],
      automaticTax: false,
      invoices: false,
      v2WebhookSecret: null,
    });
    expect(
      readStripeConfig({
        ...full,
        STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_connect",
        STRIPE_AUTOMATIC_TAX: "1",
      }),
    ).toEqual({
      secretKey: "sk_test_abc",
      webhookSecrets: ["whsec_abc", "whsec_connect"],
      automaticTax: true,
      invoices: false,
      v2WebhookSecret: null,
    });
  });

  it("facturas y eventos v2 van por interruptor y secreto propios (PAY-06, VEN-01)", () => {
    const c = readStripeConfig({
      ...full,
      STRIPE_INVOICE_CREATION: "1",
      STRIPE_V2_WEBHOOK_SECRET: " whsec_v2 ",
    });
    expect(c?.invoices).toBe(true);
    expect(c?.v2WebhookSecret).toBe("whsec_v2");
    expect(
      readStripeConfig({ ...full, STRIPE_V2_WEBHOOK_SECRET: "abc" })
        ?.v2WebhookSecret,
    ).toBeNull();
  });
});

describe("checkoutEnabled", () => {
  it("con claves pero sin interruptor, la compra sigue cerrada", () => {
    expect(checkoutEnabled(full)).toBe(false);
    expect(checkoutEnabled({ ...full, CHECKOUT_ENABLED: "0" })).toBe(false);
  });

  it("el interruptor solo no basta: hacen falta las claves", () => {
    expect(checkoutEnabled({ CHECKOUT_ENABLED: "1" })).toBe(false);
  });

  it("claves e interruptor abren la compra", () => {
    expect(checkoutEnabled({ ...full, CHECKOUT_ENABLED: "1" })).toBe(true);
  });
});
