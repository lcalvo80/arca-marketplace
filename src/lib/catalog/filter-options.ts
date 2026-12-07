/**
 * Opciones de los filtros del catálogo, sin Zod: las usa el formulario del
 * navegador y así no carga el validador (unos 80 KB).
 */

export const SORTS = [
  "relevance",
  "new",
  "popular",
  "rating",
  "price_asc",
  "price_desc",
] as const;
export type Sort = (typeof SORTS)[number];

export const SORT_LABELS: Record<Sort, string> = {
  relevance: "Relevancia",
  new: "Más nuevos",
  popular: "Más vendidos",
  rating: "Mejor valorados",
  price_asc: "Precio: de menor a mayor",
  price_desc: "Precio: de mayor a menor",
};

export const PRICES = ["all", "free", "paid"] as const;
export type PriceFilter = (typeof PRICES)[number];

export const LICENSES = ["personal", "commercial"] as const;
export type License = (typeof LICENSES)[number];

export const LICENSE_LABELS: Record<License, string> = {
  personal: "Uso personal",
  commercial: "Uso comercial",
};

export const MIN_RATINGS = [4, 3] as const;

export const PAGE_SIZE = 24;
export const MAX_PAGE = 200;

export type CatalogFilters = {
  q: string;
  category: string | null;
  price: PriceFilter;
  minRating: number | null;
  license: License | null;
  sort: Sort;
  page: number;
};

export const DEFAULT_FILTERS: CatalogFilters = {
  q: "",
  category: null,
  price: "all",
  minRating: null,
  license: null,
  sort: "relevance",
  page: 1,
};
