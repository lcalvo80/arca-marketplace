import { describe, expect, it } from "vitest";
import { waitlistSchema } from "./waitlist";

describe("waitlistSchema", () => {
  it("acepta un correo válido y un rol conocido", () => {
    const r = waitlistSchema.safeParse({
      email: "ana@example.com",
      role: "creator",
    });
    expect(r.success && r.data.role).toBe("creator");
  });

  it("un rol desconocido pasa a «both»", () => {
    const r = waitlistSchema.safeParse({ email: "ana@example.com", role: "x" });
    expect(r.success && r.data.role).toBe("both");
  });

  it("rechaza un correo no válido", () => {
    expect(
      waitlistSchema.safeParse({ email: "no", role: "buyer" }).success,
    ).toBe(false);
  });
});

describe("waitlistSource", () => {
  it("solo acepta páginas conocidas", async () => {
    const { waitlistSource } = await import("./waitlist");
    expect(waitlistSource("creators")).toBe("creators");
    expect(waitlistSource("waitlist")).toBe("waitlist");
    expect(waitlistSource("otra")).toBe("home");
    expect(waitlistSource(null)).toBe("home");
  });
});

describe("surveySchema", () => {
  it("se queda solo con las categorías del catálogo y en su orden", async () => {
    const { surveySchema } = await import("./waitlist");
    const r = surveySchema.safeParse({
      role: "buyer",
      categories: ["utilidades", "casinos", "productividad", "productividad"],
      price: "5_15",
      comment: "  Plantillas de facturas  ",
    });
    expect(r.success && r.data).toEqual({
      role: "buyer",
      categories: ["productividad", "utilidades"],
      price: "5_15",
      comment: "Plantillas de facturas",
    });
  });

  it("un comentario vacío se guarda como nulo", async () => {
    const { surveySchema } = await import("./waitlist");
    const r = surveySchema.safeParse({
      role: "x",
      categories: [],
      price: "gratis",
      comment: "   ",
    });
    expect(r.success && r.data.comment).toBeNull();
    expect(r.success && r.data.role).toBe("both");
  });

  it("exige un tramo de precio conocido", async () => {
    const { surveySchema } = await import("./waitlist");
    expect(
      surveySchema.safeParse({ role: "buyer", categories: [], price: null })
        .success,
    ).toBe(false);
    expect(
      surveySchema.safeParse({
        role: "buyer",
        categories: [],
        price: "un_millon",
      }).success,
    ).toBe(false);
  });

  it("un comentario demasiado largo se descarta, no rompe la respuesta", async () => {
    const { surveySchema, SURVEY_COMMENT_MAX } = await import("./waitlist");
    const r = surveySchema.safeParse({
      role: "buyer",
      categories: [],
      price: "gratis",
      comment: "x".repeat(SURVEY_COMMENT_MAX + 1),
    });
    expect(r.success && r.data.comment).toBeNull();
  });
});

describe("parseSurveySummary", () => {
  it("lee el resumen de la base de datos", async () => {
    const { parseSurveySummary } = await import("./waitlist");
    expect(
      parseSurveySummary({
        total: 3,
        roles: { buyer: 2, both: 1 },
        prices: { gratis: 1, "5_15": 2 },
        categories: { productividad: 2, casinos: 9 },
        comments: [
          { comment: "Facturas", created_at: "2026-12-17T10:00:00Z" },
          { comment: 7 },
        ],
      }),
    ).toEqual({
      total: 3,
      roles: { buyer: 2, both: 1 },
      prices: { gratis: 1, "5_15": 2 },
      categories: { productividad: 2 },
      comments: [{ comment: "Facturas", created_at: "2026-12-17T10:00:00Z" }],
    });
  });

  it("sin datos devuelve un resumen vacío", async () => {
    const { parseSurveySummary } = await import("./waitlist");
    expect(parseSurveySummary(null)).toEqual({
      total: 0,
      roles: {},
      prices: {},
      categories: {},
      comments: [],
    });
  });
});
