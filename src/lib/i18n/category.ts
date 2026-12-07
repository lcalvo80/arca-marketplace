import type messages from "../../../messages/es.json";

type CategoryKey = keyof (typeof messages)["categories"];
type CategoryTranslator = {
  (key: CategoryKey): string;
  has: (key: CategoryKey) => boolean;
};

/** Nombre de una categoría en el idioma activo; si no hay traducción, el de la base de datos. */
export function categoryLabel(
  t: CategoryTranslator,
  slug: string | null | undefined,
  fallback: string | null | undefined,
): string | null {
  if (slug && t.has(slug as CategoryKey)) return t(slug as CategoryKey);
  return fallback ?? null;
}
