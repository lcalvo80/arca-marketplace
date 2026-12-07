import { sentryDsn } from "./config";

/**
 * Registra un error que la aplicación ha capturado (y por eso Next.js no ve):
 * en el log siempre y en Sentry si está activo. `area` agrupa las alertas
 * (p. ej. «webhook-stripe»). Nunca pases datos personales en `tags`.
 */
export async function reportError(
  error: unknown,
  area: string,
  tags: Record<string, string> = {},
): Promise<void> {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[${area}]`, message, tags);
  if (!sentryDsn()) return;
  try {
    const Sentry = await import("@sentry/nextjs");
    Sentry.captureException(error, { tags: { area, ...tags } });
    await Sentry.flush(2000);
  } catch {
    // Sentry no disponible: ya está en el log.
  }
}
