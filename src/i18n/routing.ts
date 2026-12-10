import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALES } from "@/lib/i18n/locale";

/**
 * Idiomas de Glivik: todas las URL llevan prefijo (/es, /en). El idioma de una URL sin
 * prefijo lo decide nuestro proxy (src/proxy.ts), no el middleware de next-intl.
 * La cookie solo se escribe al cambiar de idioma con el selector.
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
  localeCookie: { name: LOCALE_COOKIE, maxAge: 60 * 60 * 24 * 365 },
  alternateLinks: false,
});
