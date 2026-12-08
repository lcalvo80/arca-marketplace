import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  exploreHref,
  filtersToSearch,
  hasActiveFilters,
  parseFilters,
  totalPages,
} from "./filters";

describe("parseFilters", () => {
  it("sin parámetros devuelve los valores por defecto", () => {
    expect(parseFilters({})).toEqual(DEFAULT_FILTERS);
  });

  it("lee todos los filtros válidos", () => {
    expect(
      parseFilters({
        q: "  kanban  ",
        category: "productividad",
        price: "paid",
        rating: "4",
        license: "commercial",
        sort: "price_asc",
        page: "3",
      }),
    ).toEqual({
      q: "kanban",
      category: "productividad",
      price: "paid",
      minRating: 4,
      license: "commercial",
      sort: "price_asc",
      page: 3,
    });
  });

  it("ignora valores no válidos sin romper la página", () => {
    expect(
      parseFilters({
        category: "../../etc",
        price: "gratis",
        rating: "5",
        license: "pirata",
        sort: "drop table",
        page: "-2",
      }),
    ).toEqual(DEFAULT_FILTERS);
  });

  it("usa el primer valor si un parámetro se repite", () => {
    expect(parseFilters({ sort: ["new", "popular"] }).sort).toBe("new");
  });

  it("recorta búsquedas largas y limita la página", () => {
    expect(parseFilters({ q: "a".repeat(300) }).q).toHaveLength(100);
    expect(parseFilters({ page: "99999" }).page).toBe(1);
  });
});

describe("filtersToSearch y exploreHref", () => {
  it("omite los valores por defecto", () => {
    expect(filtersToSearch(DEFAULT_FILTERS).toString()).toBe("");
    expect(exploreHref({})).toBe("/explore");
  });

  it("ida y vuelta: la URL reproduce los mismos filtros", () => {
    const filters = {
      ...DEFAULT_FILTERS,
      q: "gráficos de ventas",
      category: "utilidades",
      price: "free" as const,
      minRating: 3,
      license: "personal" as const,
      sort: "new" as const,
      page: 2,
    };
    const search = filtersToSearch(filters);
    expect(parseFilters(Object.fromEntries(search))).toEqual(filters);
  });
});

describe("categorías retiradas (V2.0, PRO-04)", () => {
  it("los enlaces antiguos llevan a la categoría nueva", () => {
    expect(parseFilters({ category: "negocio" }).category).toBe("negocios");
    expect(parseFilters({ category: "datos" }).category).toBe("utilidades");
    expect(parseFilters({ category: "juegos" }).category).toBe("educacion");
    expect(parseFilters({ category: "automatizacion" }).category).toBe(
      "automatizacion",
    );
  });
});

describe("hasActiveFilters y totalPages", () => {
  it("detecta filtros activos (el orden y la página no cuentan)", () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, sort: "new" })).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, price: "free" })).toBe(true);
  });

  it("calcula páginas con mínimo 1", () => {
    expect(totalPages(0)).toBe(1);
    expect(totalPages(24)).toBe(1);
    expect(totalPages(25)).toBe(2);
  });
});
