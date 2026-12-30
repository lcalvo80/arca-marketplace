import { getLocale } from "next-intl/server";
import { splitLocale, toLocale, withLocale } from "./locale";

/**
 * Rutas internas con el idioma de la petición, para redirigir sin pasar antes
 * por una URL sin `/es` o `/en`: `redirect(to("/library"))`.
 */
export async function localePath(): Promise<(path: string) => string> {
  const locale = toLocale(await getLocale());
  return (path) => {
    if (splitLocale(path).locale) return path;
    return path.startsWith("/?")
      ? `/${locale}${path.slice(1)}`
      : withLocale(locale, path);
  };
}
