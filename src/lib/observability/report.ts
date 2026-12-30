import { sentryDsn } from "./config";

/**
 * Áreas de los errores que la aplicación captura (R4). Cada una es una etiqueta
 * `area` en Sentry y tiene su alerta en docs/runbooks/activar-observabilidad.md:
 * si añades una, añádela aquí y en la guía (un test lo comprueba).
 */
export const ALERT_AREAS = {
  "webhook-stripe": "Un evento de Stripe no se ha podido procesar.",
  "stripe-checkout": "No se ha podido abrir el pago de un pedido.",
  "stripe-checkout-attach":
    "El pago se abrió, pero no se pudo enlazar con el pedido.",
  "stripe-refund": "Una devolución no se ha podido enviar a Stripe.",
  "package-integrity":
    "Un archivo guardado no coincide con la versión aprobada y no se entrega.",
  "stripe-dispute-evidence":
    "No se han podido preparar las pruebas de una disputa en Stripe.",
  reconciliation:
    "La conciliación diaria con Stripe encontró diferencias o no pudo terminar.",
  "package-scan":
    "Un paquete no se ha podido analizar o la limpieza de subidas ha fallado.",
  "alert-test": "Prueba de alertas desde Admin → Ajustes.",
} as const;

export type AlertArea = keyof typeof ALERT_AREAS;

/**
 * Registra un error que la aplicación ha capturado (y por eso Next.js no ve):
 * en el log siempre y en Sentry si está activo. `area` agrupa las alertas.
 * Nunca pases datos personales en `tags`. Devuelve si llegó a Sentry.
 */
export async function reportError(
  error: unknown,
  area: AlertArea,
  tags: Record<string, string> = {},
): Promise<boolean> {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[${area}]`, message, tags);
  if (!sentryDsn()) return false;
  try {
    const Sentry = await import("@sentry/nextjs");
    Sentry.captureException(error, { tags: { area, ...tags } });
    return await Sentry.flush(2000);
  } catch {
    // Sentry no disponible: ya está en el log.
    return false;
  }
}
