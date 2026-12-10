import type Stripe from "stripe";

// Cuentas de cobro de los creadores con Accounts v2 (VEN-01). Glivik es un
// marketplace con cargos de destino: la cuenta del creador solo recibe
// transferencias («recipient»), usa el panel Express de Stripe y Glivik asume
// las comisiones de Stripe y los saldos negativos («application»). Es la
// combinación que Stripe exige para recipient + stripe_transfers.

export type CreatorAccountInput = {
  profileId: string;
  email: string;
  displayName: string | null;
  /** País del creador (ISO 3166-1, minúsculas). Por defecto España (D05). */
  country?: string;
};

/** País por defecto de los creadores mientras D05 solo abre España. */
export const DEFAULT_CREATOR_COUNTRY = "es";

/** Parámetros para crear la cuenta de cobros de un creador. */
export function recipientAccountParams(
  input: CreatorAccountInput,
): Stripe.V2.Core.AccountCreateParams {
  const email = input.email.trim();
  if (!email) throw new Error("La cuenta de cobros necesita un correo");
  const name = input.displayName?.trim();
  return {
    contact_email: email,
    // Stripe exige el país antes de pedir la configuración recipient.
    identity: {
      country: (input.country ?? DEFAULT_CREATOR_COUNTRY).toLowerCase(),
    },
    ...(name ? { display_name: name.slice(0, 100) } : {}),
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
    metadata: { profile_id: input.profileId },
  };
}

/** Enlace de un solo uso al alta en Stripe (datos personales y bancarios). */
export function onboardingLinkParams(
  accountId: string,
  urls: { refresh: string; return: string },
): Stripe.V2.Core.AccountLinkCreateParams {
  return {
    account: accountId,
    use_case: {
      type: "account_onboarding",
      account_onboarding: {
        refresh_url: urls.refresh,
        return_url: urls.return,
      },
    },
  };
}

/** Enlace de un solo uso al panel Express del creador. */
export function dashboardLinkParams(
  accountId: string,
  refreshUrl: string,
): Stripe.V2.Core.AccountLinkCreateParams {
  return {
    account: accountId,
    use_case: {
      type: "account_dashboard",
      account_dashboard: { refresh_url: refreshUrl },
    },
  };
}

export type AccountReadiness = {
  /** Puede recibir el dinero de las ventas (stripe_transfers activa). */
  transfers: boolean;
  /** Puede pasar ese dinero a su banco. */
  payouts: boolean;
};

/**
 * Estado de la cuenta según sus capacidades v2. Solo «active» cuenta: pending,
 * restricted o unsupported no venden. Si Stripe no informa de la capacidad de
 * pagos al banco, se toma la de transferencias.
 */
export function accountReadiness(
  account: Pick<Stripe.V2.Core.Account, "configuration">,
): AccountReadiness {
  const balance =
    account.configuration?.recipient?.capabilities?.stripe_balance;
  const transfers = balance?.stripe_transfers?.status === "active";
  const payouts = balance?.payouts
    ? balance.payouts.status === "active"
    : transfers;
  return { transfers, payouts: transfers && payouts };
}

/** Eventos v2 que cambian el estado de una cuenta de cobros. */
export const ACCOUNT_EVENT_TYPES = [
  "v2.core.account[configuration.recipient].capability_status_updated",
  "v2.core.account[requirements].updated",
  "v2.core.account.updated",
] as const;

export function isAccountEvent(type: string): boolean {
  return (ACCOUNT_EVENT_TYPES as readonly string[]).includes(type);
}
