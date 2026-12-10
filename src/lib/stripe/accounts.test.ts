import { describe, expect, it } from "vitest";
import {
  accountReadiness,
  dashboardLinkParams,
  isAccountEvent,
  onboardingLinkParams,
  recipientAccountParams,
} from "./accounts";

describe("recipientAccountParams (VEN-01)", () => {
  it("crea una cuenta que solo recibe transferencias, con panel Express y riesgos de Glivik", () => {
    const p = recipientAccountParams({
      profileId: "u1",
      email: " ana@example.com ",
      displayName: "Ana",
    });
    expect(p).toEqual({
      contact_email: "ana@example.com",
      identity: { country: "es" },
      display_name: "Ana",
      dashboard: "express",
      defaults: {
        responsibilities: {
          fees_collector: "application",
          losses_collector: "application",
        },
      },
      configuration: {
        recipient: {
          capabilities: {
            stripe_balance: { stripe_transfers: { requested: true } },
          },
        },
      },
      metadata: { profile_id: "u1" },
    });
    // Nada de tipos antiguos ni de cobros directos con tarjeta.
    expect(JSON.stringify(p)).not.toMatch(/"type"|card_payments|merchant/);
  });

  it("envía el país del creador (España por defecto, D05)", () => {
    const base = { profileId: "u1", email: "a@x.es", displayName: null };
    expect(recipientAccountParams(base).identity).toEqual({ country: "es" });
    expect(recipientAccountParams({ ...base, country: "PT" }).identity).toEqual(
      { country: "pt" },
    );
  });

  it("sin nombre no envía display_name, y sin correo no crea la cuenta", () => {
    const p = recipientAccountParams({
      profileId: "u1",
      email: "a@b.es",
      displayName: "  ",
    });
    expect(p).not.toHaveProperty("display_name");
    expect(() =>
      recipientAccountParams({
        profileId: "u1",
        email: " ",
        displayName: null,
      }),
    ).toThrow();
  });
});

describe("enlaces de cuenta", () => {
  it("alta con URL de vuelta y de reintento", () => {
    expect(
      onboardingLinkParams("acct_1", {
        refresh: "https://x/r",
        return: "https://x/v",
      }),
    ).toEqual({
      account: "acct_1",
      use_case: {
        type: "account_onboarding",
        account_onboarding: {
          refresh_url: "https://x/r",
          return_url: "https://x/v",
        },
      },
    });
  });

  it("panel Express con un enlace nuevo cada vez", () => {
    expect(dashboardLinkParams("acct_1", "https://x/c").use_case).toEqual({
      type: "account_dashboard",
      account_dashboard: { refresh_url: "https://x/c" },
    });
  });
});

describe("accountReadiness", () => {
  const withBalance = (stripe_balance: unknown) =>
    ({
      configuration: { recipient: { capabilities: { stripe_balance } } },
    }) as never;

  it("solo «active» permite vender", () => {
    for (const status of ["pending", "restricted", "unsupported"]) {
      expect(
        accountReadiness(withBalance({ stripe_transfers: { status } })),
      ).toEqual({ transfers: false, payouts: false });
    }
    expect(
      accountReadiness(withBalance({ stripe_transfers: { status: "active" } })),
    ).toEqual({ transfers: true, payouts: true });
  });

  it("los pagos al banco siguen su propia capacidad si Stripe la informa", () => {
    expect(
      accountReadiness(
        withBalance({
          stripe_transfers: { status: "active" },
          payouts: { status: "restricted" },
        }),
      ),
    ).toEqual({ transfers: true, payouts: false });
  });

  it("sin configuración, no está lista", () => {
    expect(accountReadiness({ configuration: null } as never)).toEqual({
      transfers: false,
      payouts: false,
    });
  });
});

describe("isAccountEvent", () => {
  it("reconoce los avisos v2 de cuentas y no otros", () => {
    expect(
      isAccountEvent(
        "v2.core.account[configuration.recipient].capability_status_updated",
      ),
    ).toBe(true);
    expect(isAccountEvent("v2.core.account[requirements].updated")).toBe(true);
    expect(isAccountEvent("v1.billing.meter.error_report_triggered")).toBe(
      false,
    );
  });
});
