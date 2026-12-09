/**
 * IAM-02: los cambios sensibles (correo, cierre de cuenta) piden haber
 * iniciado sesión hace poco. Supabase anota en el token (`amr`) cuándo se
 * autenticó la persona con cada método; refrescar la sesión no lo cambia.
 */
export const REAUTH_MAX_AGE_SECONDS = 15 * 60;

type AmrEntry = { method?: unknown; timestamp?: unknown };

/** Segundos (época Unix) del último inicio de sesión, o null si no consta. */
export function lastSignInAt(claims: { amr?: unknown }): number | null {
  if (!Array.isArray(claims.amr)) return null;
  const times = (claims.amr as AmrEntry[])
    .map((a) => a?.timestamp)
    .filter((t): t is number => typeof t === "number" && Number.isFinite(t));
  return times.length ? Math.max(...times) : null;
}

export function isRecentSignIn(
  claims: { amr?: unknown },
  nowSeconds: number,
  maxAge = REAUTH_MAX_AGE_SECONDS,
): boolean {
  const at = lastSignInAt(claims);
  return at !== null && at <= nowSeconds + 60 && nowSeconds - at <= maxAge;
}

/** Texto que hay que escribir para confirmar el cierre, por idioma. */
export const CLOSE_CONFIRMATION = { es: "CERRAR", en: "CLOSE" } as const;

/** Igual que isRecentSignIn, con la hora actual. */
export function signedInRecently(claims: { amr?: unknown }): boolean {
  return isRecentSignIn(claims, Math.floor(Date.now() / 1000));
}
