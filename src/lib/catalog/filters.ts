import { z } from "@/lib/zod";

/** Filtros del catálogo (/explore). Todo llega de la URL, así que se valida y se normaliza. */

export {
  DEFAULT_FILTERS,
  LICENSE_LABELS,
  LICENSES,
  MAX_PAGE,
  MIN_RATINGS,
  PAGE_SIZE,
  PRICES,
  SORT_LABELS,
  SORTS,
} from "./filter-options";
export type {
  CatalogFilters,
  License,
  PriceFilter,
  Sort,
} from "./filter-options";
import {
  DEFAULT_FILTERS,
  LICENSES,
  MAX_PAGE,
  MIN_RATINGS,
  PAGE_SIZE,
  PRICES,
  SORTS,
  type CatalogFilters,
} from "./filter-options";

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Un valor no válido no rompe la página: se ignora y se usa el valor por defecto. */
function lenient<T extends z.ZodType>(schema: T, fallback: z.infer<T>) {
  return z.preprocess(first, schema).catch(fallback);
}

/**
 * Categorías retiradas con la V2.0 (PRO-04) y la que las sustituye: los
 * enlaces ya compartidos siguen llevando a productos parecidos.
 */
export const LEGACY_CATEGORIES: Readonly<Record<string, string>> = {
  negocio: "negocios",
  marketing: "negocios",
  datos: "utilidades",
  juegos: "educacion",
  salud: "productividad",
};

const filtersSchema = z.object({
  q: lenient(
    z
      .string()
      .transform((v) => v.trim().slice(0, 100))
      .default(""),
    "",
  ),
  category: lenient(
    z
      .string()
      .regex(/^[a-z0-9-]{2,40}$/)
      .transform((slug) => LEGACY_CATEGORIES[slug] ?? slug)
      .nullable()
      .default(null),
    null,
  ),
  price: lenient(z.enum(PRICES).default("all"), "all"),
  rating: lenient(
    z.coerce
      .number()
      .refine((n) => (MIN_RATINGS as readonly number[]).includes(n))
      .nullable()
      .default(null),
    null,
  ),
  license: lenient(z.enum(LICENSES).nullable().default(null), null),
  sort: lenient(z.enum(SORTS).default("relevance"), "relevance"),
  page: lenient(z.coerce.number().int().min(1).max(MAX_PAGE).default(1), 1),
});

export function parseFilters(params: RawParams): CatalogFilters {
  const f = filtersSchema.parse(params);
  return {
    q: f.q,
    category: f.category,
    price: f.price,
    minRating: f.rating,
    license: f.license,
    sort: f.sort,
    page: f.page,
  };
}

/** Convierte filtros en query string, omitiendo los valores por defecto (URLs cortas y compartibles). */
export function filtersToSearch(
  filters: Partial<CatalogFilters>,
): URLSearchParams {
  const f = { ...DEFAULT_FILTERS, ...filters };
  const search = new URLSearchParams();
  if (f.q) search.set("q", f.q);
  if (f.category) search.set("category", f.category);
  if (f.price !== "all") search.set("price", f.price);
  if (f.minRating !== null) search.set("rating", String(f.minRating));
  if (f.license) search.set("license", f.license);
  if (f.sort !== "relevance") search.set("sort", f.sort);
  if (f.page > 1) search.set("page", String(f.page));
  return search;
}

export function exploreHref(filters: Partial<CatalogFilters>): string {
  const search = filtersToSearch(filters).toString();
  return search ? `/explore?${search}` : "/explore";
}

export function hasActiveFilters(f: CatalogFilters): boolean {
  return (
    f.q !== "" ||
    f.category !== null ||
    f.price !== "all" ||
    f.minRating !== null ||
    f.license !== null
  );
}

export function totalPages(total: number): number {
  return Math.min(Math.max(Math.ceil(total / PAGE_SIZE), 1), MAX_PAGE);
}
