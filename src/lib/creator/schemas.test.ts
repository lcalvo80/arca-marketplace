import { describe, expect, it } from "vitest";
import {
  compareSemver,
  detailsSchema,
  missingForReview,
  nextVersion,
  parsePriceToCents,
  parseTags,
  PLACEHOLDER_TITLE,
  pricingSchema,
  rejectionSchema,
  slugify,
  versionSchema,
} from "./schemas";

describe("slugify", () => {
  it("quita acentos, símbolos y espacios", () => {
    expect(slugify("Panel de Ventas · 2.0 ¡Ñandú!")).toBe(
      "panel-de-ventas-2-0-nandu",
    );
    expect(slugify("¡¡!!")).toBe("artefacto");
    expect(slugify("a".repeat(100))).toHaveLength(70);
  });
});

describe("parseTags", () => {
  it("limpia, quita repetidos y limita a 10", () => {
    expect(
      parseTags(" Kanban, kanban ,Gestión de tareas, x, <script> "),
    ).toEqual(["kanban", "gestión-de-tareas", "script"]);
    expect(
      parseTags(Array.from({ length: 15 }, (_, i) => `tag${i}`).join(",")),
    ).toHaveLength(10);
  });
});

describe("parsePriceToCents", () => {
  it.each([
    ["12", 1200],
    ["12,5", 1250],
    ["12.50 €", 1250],
    ["0", 0],
    ["", 0],
  ])("%j → %d", (raw, cents) => {
    expect(parsePriceToCents(raw)).toBe(cents);
  });
  it.each(["-1", "1,234", "abc", "1.2.3"])("rechaza %j", (raw) => {
    expect(parsePriceToCents(raw)).toBeNull();
  });
});

describe("versiones", () => {
  it("compara y sugiere la siguiente", () => {
    expect(compareSemver("1.10.0", "1.9.9")).toBeGreaterThan(0);
    expect(nextVersion([])).toBe("1.0.0");
    expect(nextVersion(["1.0.0", "1.10.2", "1.9.0", "x"])).toBe("1.11.0");
  });
  it("valida el formulario de versión", () => {
    expect(
      versionSchema.safeParse({ version: "2.0.0", changelogMd: "Nuevo diseño" })
        .success,
    ).toBe(true);
    expect(
      versionSchema.safeParse({ version: "v2", changelogMd: "Nuevo diseño" })
        .success,
    ).toBe(false);
    expect(
      versionSchema.safeParse({ version: "2.0.0", changelogMd: "" }).success,
    ).toBe(false);
  });
});

describe("detailsSchema", () => {
  const base = {
    title: "  Panel de ventas ",
    tagline: "",
    descriptionMd: "",
    categoryId: "3",
    tags: "datos, csv",
    requirementsMd: "",
    claudeShareUrl: "",
    instructionsMd: "",
  };
  it("normaliza vacíos a null y convierte etiquetas", () => {
    expect(detailsSchema.parse(base)).toMatchObject({
      title: "Panel de ventas",
      tagline: null,
      categoryId: 3,
      tags: ["datos", "csv"],
      claudeShareUrl: null,
    });
  });
  it("rechaza títulos cortos y enlaces sin https", () => {
    expect(detailsSchema.safeParse({ ...base, title: "ab" }).success).toBe(
      false,
    );
    expect(
      detailsSchema.safeParse({
        ...base,
        claudeShareUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
    expect(
      detailsSchema.parse({ ...base, categoryId: "" }).categoryId,
    ).toBeNull();
  });
});

describe("pricingSchema", () => {
  it("acepta gratis o desde 2 € (B-07)", () => {
    expect(
      pricingSchema.parse({ price: "0", currency: "EUR", license: "personal" })
        .price,
    ).toBe(0);
    expect(
      pricingSchema.parse({
        price: "9,99",
        currency: "USD",
        license: "commercial",
      }),
    ).toEqual({
      price: 999,
      // D05: solo euros; cualquier otra moneda se guarda como EUR.
      currency: "EUR",
      license: "commercial",
    });
    expect(pricingSchema.safeParse({ price: "1,99" }).success).toBe(false);
    expect(pricingSchema.safeParse({ price: "2" }).success).toBe(true);
    expect(
      pricingSchema.safeParse({
        price: "0,50",
        currency: "EUR",
        license: "personal",
      }).success,
    ).toBe(false);
    expect(
      pricingSchema.safeParse({
        price: "hola",
        currency: "EUR",
        license: "personal",
      }).success,
    ).toBe(false);
    expect(
      pricingSchema.parse({ price: "5", currency: "GBP", license: "x" }),
    ).toMatchObject({
      currency: "EUR",
      license: "personal",
    });
  });
});

describe("rejectionSchema y missingForReview", () => {
  it("exige un motivo de rechazo con contenido", () => {
    expect(rejectionSchema.safeParse("corto").success).toBe(false);
    expect(
      rejectionSchema.safeParse("La demo no carga en el navegador.").success,
    ).toBe(true);
  });

  it("lista lo que falta para enviar a revisión", () => {
    expect(
      missingForReview({
        title: PLACEHOLDER_TITLE,
        tagline: null,
        descriptionMd: "corta",
        categoryId: null,
        coverPath: null,
        hasPackage: false,
      }),
    ).toHaveLength(6);
    expect(
      missingForReview({
        title: "Panel de ventas",
        tagline: "Gráficos desde un CSV",
        descriptionMd: "Sube un CSV y obtén gráficos de ventas al momento.",
        categoryId: 1,
        coverPath: "u/a/media/1-c.png",
        hasPackage: true,
      }),
    ).toEqual([]);
  });
});
