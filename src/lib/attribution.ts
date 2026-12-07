/*
 * Atribución sin cookies: los parámetros UTM y el código de referido (?ref=)
 * se leen de la URL de la página y viajan en el formulario. No se guarda nada
 * en el navegador.
 */

export const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "ref",
] as const;

export type Attribution = Partial<
  Record<(typeof ATTRIBUTION_KEYS)[number], string>
>;

const SAFE = /^[\w.\-]{1,80}$/;

/** Solo valores cortos y sin caracteres raros; el referido, en minúsculas. */
export function pickAttribution(
  params: Record<string, string | string[] | undefined | null> | FormData,
): Attribution {
  const get = (key: string): unknown =>
    params instanceof FormData ? params.get(key) : params[key];
  const out: Attribution = {};
  for (const key of ATTRIBUTION_KEYS) {
    const value = get(key);
    if (typeof value === "string" && SAFE.test(value))
      out[key] = key === "ref" ? value.toLowerCase() : value;
  }
  return out;
}

/** Añade la atribución a una ruta interna (p. ej. el enlace de alta). */
export function withAttribution(
  path: string,
  attribution: Attribution,
): string {
  const url = new URL(path, "http://x");
  for (const [k, v] of Object.entries(attribution)) url.searchParams.set(k, v);
  return `${url.pathname}${url.search}`;
}

/** Referido que venga dentro de la ruta `next` del login. */
export function refFromPath(path: string): string | null {
  try {
    return (
      pickAttribution(
        Object.fromEntries(new URL(path, "http://x").searchParams),
      ).ref ?? null
    );
  } catch {
    return null;
  }
}

/** Enlace para invitar: la página de creadores con tu usuario como referido. */
export function inviteUrl(siteUrl: string, username: string): string {
  return `${siteUrl.replace(/\/$/, "")}/creators?ref=${encodeURIComponent(username)}`;
}
