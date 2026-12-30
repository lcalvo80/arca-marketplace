// Configuración de Stripe. Mientras falte alguna clave, los pagos quedan
// apagados: la web funciona, lo gratis se puede conseguir y el botón de compra
// explica que las compras llegan pronto. Ver docs/runbooks/activar-stripe.md.

export type StripeConfig = {
  secretKey: string;
  /** Secretos de firma del webhook: el de la cuenta y, si existe, el de Connect. */
  webhookSecrets: string[];
  /** Stripe Tax calcula el IVA (requiere activarlo y registrarse en Stripe). */
  automaticTax: boolean;
  /** Checkout emite factura en PDF de cada compra (PAY-06, depende de D03). */
  invoices: boolean;
  /** Secreto del destino de eventos v2 (cuentas de creadores), si existe. */
  v2WebhookSecret: string | null;
  /**
   * Ámbito de los pagos de este entorno (`STRIPE_EVENT_SCOPE`). Las pruebas
   * automáticas comparten la cuenta de Stripe en modo prueba con `dev`: cada
   * entorno marca sus pagos y el webhook ignora los de otro ámbito. Sin valor
   * (lo normal en `dev` y producción), solo se atienden los pagos sin marca.
   */
  eventScope: string | null;
};

type Env = Record<string, string | undefined>;

function serverEnv(): Env {
  return {
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    STRIPE_CONNECT_WEBHOOK_SECRET: process.env.STRIPE_CONNECT_WEBHOOK_SECRET,
    STRIPE_AUTOMATIC_TAX: process.env.STRIPE_AUTOMATIC_TAX,
    STRIPE_INVOICE_CREATION: process.env.STRIPE_INVOICE_CREATION,
    STRIPE_V2_WEBHOOK_SECRET: process.env.STRIPE_V2_WEBHOOK_SECRET,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    CHECKOUT_ENABLED: process.env.CHECKOUT_ENABLED,
    STRIPE_EVENT_SCOPE: process.env.STRIPE_EVENT_SCOPE,
  };
}

/** Lee la configuración. Devuelve null si falta algo imprescindible. */
export function readStripeConfig(env: Env = serverEnv()): StripeConfig | null {
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim();
  const supabaseSecret = env.SUPABASE_SECRET_KEY?.trim();
  if (!secretKey || !webhookSecret || !supabaseSecret) return null;
  if (!/^(sk|rk)_(test|live)_/.test(secretKey)) return null;
  if (!webhookSecret.startsWith("whsec_")) return null;
  const connectSecret = env.STRIPE_CONNECT_WEBHOOK_SECRET?.trim();
  return {
    secretKey,
    webhookSecrets: connectSecret?.startsWith("whsec_")
      ? [webhookSecret, connectSecret]
      : [webhookSecret],
    automaticTax: env.STRIPE_AUTOMATIC_TAX?.trim() === "1",
    invoices: env.STRIPE_INVOICE_CREATION?.trim() === "1",
    v2WebhookSecret: env.STRIPE_V2_WEBHOOK_SECRET?.trim().startsWith("whsec_")
      ? env.STRIPE_V2_WEBHOOK_SECRET.trim()
      : null,
    eventScope: /^[a-z0-9-]{1,40}$/.test(env.STRIPE_EVENT_SCOPE?.trim() ?? "")
      ? env.STRIPE_EVENT_SCOPE!.trim()
      : null,
  };
}

/** ¿Están los pagos encendidos? */
export function paymentsEnabled(env?: Env): boolean {
  return readStripeConfig(env) !== null;
}

/**
 * ¿Se pueden iniciar compras nuevas? Además de las claves de Stripe hace falta
 * `CHECKOUT_ENABLED=1`, que solo se activa con el visto bueno legal y fiscal
 * (V2.0: POR-06, PAY-06, GATE-06; ADR 0008). Los webhooks y los reembolsos
 * dependen solo de `paymentsEnabled`, para cerrar lo que ya esté en curso.
 *
 * Con una clave real exige además `STRIPE_AUTOMATIC_TAX=1` (B-06): la ficha dice
 * «IVA incluido» y, sin calcularlo, Glivik lo pagaría de su comisión.
 */
export function checkoutEnabled(env: Env = serverEnv()): boolean {
  const config = readStripeConfig(env);
  if (!config || env.CHECKOUT_ENABLED?.trim() !== "1") return false;
  return config.automaticTax || !/^(sk|rk)_live_/.test(config.secretKey);
}
