/*
 * Consentimiento de cookies. Hoy Glivik solo usa cookies necesarias; la
 * categoría «medición» existe para que, si algún día se añade una herramienta
 * de estadísticas, solo se cargue con un sí explícito.
 */

export const CONSENT_COOKIE = "glivik_consent";
/** 6 meses, en segundos. */
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 182;

export type Consent = { analytics: boolean };

/** Valor guardado: «v1.analytics=1». Cualquier otra cosa = sin elección. */
export function parseConsent(value: string | undefined | null): Consent | null {
  const match = /^v1\.analytics=([01])$/.exec(value ?? "");
  return match ? { analytics: match[1] === "1" } : null;
}

export function serializeConsent(consent: Consent): string {
  return `v1.analytics=${consent.analytics ? "1" : "0"}`;
}

/** Lee la elección de una cabecera Cookie (o de document.cookie). */
export function consentFromCookieHeader(header: string): Consent | null {
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === CONSENT_COOKIE) return parseConsent(rest.join("="));
  }
  return null;
}
