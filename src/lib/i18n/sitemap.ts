import type { MetadataRoute } from "next";
import { LOCALES, withLocale } from "./locale";

type Entry = MetadataRoute.Sitemap[number];

/**
 * Una ruta sin prefijo (`/explore`) en todos los idiomas: una entrada por idioma,
 * cada una con sus alternativas `hreflang`.
 */
export function localizedEntries(
  siteUrl: string,
  path: string,
  extra: Omit<Entry, "url" | "alternates"> = {},
): Entry[] {
  const url = (locale: (typeof LOCALES)[number]) =>
    new URL(withLocale(locale, path), siteUrl).toString();
  const languages = Object.fromEntries(LOCALES.map((l) => [l, url(l)]));
  return LOCALES.map((locale) => ({
    url: url(locale),
    alternates: { languages },
    ...extra,
  }));
}
