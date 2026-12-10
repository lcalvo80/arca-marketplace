import "server-only";
import Stripe from "stripe";
import { readStripeConfig } from "./config";

let cached: { key: string; client: Stripe } | null = null;

/** Cliente de Stripe del servidor, o null si los pagos están apagados. */
export function getStripe(): Stripe | null {
  const config = readStripeConfig();
  if (!config) return null;
  if (cached?.key !== config.secretKey) {
    cached = {
      key: config.secretKey,
      client: new Stripe(config.secretKey, {
        appInfo: { name: "Glivik" },
        maxNetworkRetries: 2,
      }),
    };
  }
  return cached.client;
}
