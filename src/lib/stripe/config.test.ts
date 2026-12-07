import { describe, expect, it } from "vitest";
import { paymentsEnabled, readStripeConfig } from "./config";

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
    });
  });
});
