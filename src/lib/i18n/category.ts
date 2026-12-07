import type { Category } from "@/lib/catalog/queries";
import type { Locale } from "./locale";

/**
 * Nombre de una categoría en el idioma activo. Los nombres viven en la base de
 * datos (el admin los edita en /admin/categorias); si la categoría no está en
 * la lista, se usa el nombre que traiga la consulta.
 */
export function categoryLabel(
  categories: Pick<Category, "slug" | "name" | "nameEn">[],
  locale: Locale,
  slug: string | null | undefined,
  fallback: string | null | undefined,
): string | null {
  const found = slug ? categories.find((c) => c.slug === slug) : undefined;
  if (found) return locale === "en" ? found.nameEn : found.name;
  return fallback ?? null;
}
