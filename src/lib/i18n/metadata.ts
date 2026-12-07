import { DEFAULT_LOCALE, LOCALES, withLocale } from "./locale";

/**
 * Enlaces `hreflang` de una ruta sin prefijo (`/explore`) a sus versiones por idioma.
 * `x-default` apunta al español, el idioma predeterminado.
 */
export function languageAlternates(path: string) {
  const languages: Record<string, string> = Object.fromEntries(
    LOCALES.map((l) => [l, withLocale(l, path)]),
  );
  languages["x-default"] = withLocale(DEFAULT_LOCALE, path);
  return { languages };
}

/** `canonical` + `hreflang` de una ruta en un idioma concreto. */
export function localizedAlternates(locale: string, path: string) {
  const current = LOCALES.find((l) => l === locale) ?? DEFAULT_LOCALE;
  return { canonical: withLocale(current, path), ...languageAlternates(path) };
}
