/**
 * Configuración de Sentry (errores), PostHog (estadísticas) y Vercel Analytics
 * y Speed Insights (visitas y velocidad, C8). Todas están apagadas mientras
 * falten sus claves o su interruptor; ver docs/runbooks/activar-observabilidad.md.
 */

/** DSN de Sentry (público por diseño: solo permite enviar errores). */
export function sentryDsn(
  value: string | undefined = process.env.NEXT_PUBLIC_SENTRY_DSN,
): string | null {
  return value && /^https:\/\/[^@\s]+@[^/\s]+\/\d+$/.test(value) ? value : null;
}

/** Origen al que el navegador envía los errores (para la CSP). */
export function sentryOrigin(dsn: string | null): string | null {
  if (!dsn) return null;
  try {
    return new URL(dsn).origin;
  } catch {
    return null;
  }
}

export type PosthogConfig = { key: string; host: string; assetsHost: string };

/** PostHog solo se activa con clave y un host de PostHog (UE por defecto). */
export function posthogConfig(
  key: string | undefined = process.env.NEXT_PUBLIC_POSTHOG_KEY,
  host: string | undefined = process.env.NEXT_PUBLIC_POSTHOG_HOST,
): PosthogConfig | null {
  if (!key || !/^phc_\w+$/.test(key)) return null;
  const apiHost = (host || "https://eu.i.posthog.com").replace(/\/$/, "");
  const match = /^https:\/\/(eu|us)\.i\.posthog\.com$/.exec(apiHost);
  if (!match) return null;
  return {
    key,
    host: apiHost,
    assetsHost: `https://${match[1]}-assets.i.posthog.com`,
  };
}

/** Orígenes externos que la CSP debe permitir según lo que esté activo. */
export function observabilityOrigins(env: {
  sentryDsn?: string;
  posthogKey?: string;
  posthogHost?: string;
}): { connect: string[]; script: string[] } {
  const sentry = sentryOrigin(sentryDsn(env.sentryDsn));
  const posthog = posthogConfig(env.posthogKey, env.posthogHost);
  return {
    connect: [
      ...(sentry ? [sentry] : []),
      ...(posthog ? [posthog.host, posthog.assetsHost] : []),
    ],
    script: posthog ? [posthog.assetsHost] : [],
  };
}

/**
 * Lo que Sentry puede recoger: nada personal. Ni usuario, ni cookies, ni
 * cabeceras, ni cuerpos de petición, ni parámetros de la URL (pueden llevar
 * emails o códigos de acceso).
 */
export const SENTRY_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
} as const;

/**
 * Vercel Analytics y Speed Insights (C8): solo con NEXT_PUBLIC_VERCEL_INSIGHTS=1,
 * después de activarlos en el panel de Vercel. Sin activarlos allí, el script
 * no existe y el navegador daría un error en cada página.
 */
export function vercelInsightsEnabled(
  value: string | undefined = process.env.NEXT_PUBLIC_VERCEL_INSIGHTS,
): boolean {
  return value === "1";
}

/**
 * Dirección que se envía a Vercel: sin parámetros ni ancla, que pueden llevar
 * enlaces de acceso, búsquedas o identificadores de pago.
 */
export function urlWithoutQuery(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return url.split(/[?#]/)[0] ?? "";
  }
}
