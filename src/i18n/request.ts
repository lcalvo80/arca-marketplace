import { headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { LOCALE_HEADER } from "@/lib/i18n/server-locale";
import { toLocale, type Locale } from "@/lib/i18n/locale";

/**
 * Idioma de cada petición. En páginas y layouts sale del segmento `[locale]`
 * (next/root-params, compatible con la caché). En Server Actions y Route Handlers,
 * donde no hay root params, de la cabecera que añade el proxy.
 */
async function resolveLocale(explicit: string | undefined): Promise<Locale> {
  if (explicit) return toLocale(explicit);
  try {
    return toLocale(await rootLocale());
  } catch {
    return toLocale((await headers()).get(LOCALE_HEADER));
  }
}

export default getRequestConfig(async ({ locale }) => {
  const resolved = await resolveLocale(locale);
  return {
    locale: resolved,
    messages: (await import(`../../messages/${resolved}.json`)).default,
    timeZone: "Europe/Madrid",
  };
});
