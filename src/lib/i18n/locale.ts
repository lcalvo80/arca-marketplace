// Idiomas y rutas con prefijo de idioma. Lógica pura: la usan el proxy, el sitemap y las páginas.

export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";

/** Cookie que recuerda el idioma elegido en el selector (preferencia, no seguimiento). */
export const LOCALE_COOKIE = "glivik_locale";

/** Etiqueta BCP 47 para formatear precios, fechas y números. */
const INTL_LOCALES: Record<Locale, string> = { es: "es-ES", en: "en-GB" };
/** Código para Open Graph (`og:locale`). */
const OG_LOCALES: Record<Locale, string> = { es: "es_ES", en: "en_GB" };

export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" && (LOCALES as readonly string[]).includes(value)
  );
}

export function toLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function intlLocale(locale: Locale): string {
  return INTL_LOCALES[locale];
}

export function ogLocale(locale: Locale): string {
  return OG_LOCALES[locale];
}

/** Separa el prefijo de idioma: `/en/explore` → `{ locale: "en", path: "/explore" }`. */
export function splitLocale(pathname: string): {
  locale: Locale | null;
  path: string;
} {
  const [, first = "", ...rest] = pathname.split("/");
  if (!isLocale(first)) return { locale: null, path: pathname };
  return { locale: first, path: `/${rest.join("/")}` };
}

/** Añade el prefijo de idioma a una ruta interna: (`en`, `/explore`) → `/en/explore`. */
export function withLocale(locale: Locale, path: string): string {
  if (!path.startsWith("/")) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

// Rutas que no llevan idioma: API, callback de auth, vistas previas aisladas,
// imágenes sociales de marca y ficheros con extensión (sitemap.xml, robots.txt…).
const UNLOCALIZED = ["/api", "/auth", "/preview", "/brand/social", "/_next"];

export function isLocalizedPath(pathname: string): boolean {
  if (UNLOCALIZED.some((p) => pathname === p || pathname.startsWith(`${p}/`)))
    return false;
  // Un fichero termina en extensión; «/a/..%2Fetc» no lo es y recibe idioma.
  const last = pathname.split("/").pop() ?? "";
  return !/\.[a-z0-9]{1,8}$/i.test(last);
}

/**
 * Elige idioma para una URL sin prefijo: primero la cookie del selector,
 * después la cabecera Accept-Language (por orden de preferencia) y, si no, español.
 */
export function negotiateLocale(
  acceptLanguage: string | null,
  cookie: string | undefined,
): Locale {
  if (isLocale(cookie)) return cookie;
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const ranked = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return {
        lang: tag.toLowerCase().split("-")[0] ?? "",
        weight: Number.isFinite(weight) ? weight : 0,
        index,
      };
    })
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  const match = ranked.find((entry) => isLocale(entry.lang))?.lang;
  return isLocale(match) ? match : DEFAULT_LOCALE;
}
