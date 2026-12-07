import { describe, expect, it } from "vitest";
import { replySchema, reviewSchema } from "./schemas";

const id = "11111111-1111-4111-8111-111111111111";

describe("reviewSchema", () => {
  it("acepta estrellas y comentario opcional", () => {
    expect(
      reviewSchema.parse({ artifactId: id, rating: "4", body: "  Útil  " }),
    ).toEqual({
      artifactId: id,
      rating: 4,
      body: "Útil",
    });
    expect(
      reviewSchema.parse({ artifactId: id, rating: "5", body: "   " }).body,
    ).toBeNull();
  });

  it("rechaza estrellas fuera de 1–5 o un comentario demasiado largo", () => {
    for (const rating of ["0", "6", "3.5", "", "x"]) {
      expect(
        reviewSchema.safeParse({ artifactId: id, rating, body: "" }).success,
      ).toBe(false);
    }
    expect(
      reviewSchema.safeParse({
        artifactId: id,
        rating: "5",
        body: "a".repeat(2001),
      }).success,
    ).toBe(false);
    expect(
      reviewSchema.safeParse({ artifactId: "x", rating: "5", body: "" })
        .success,
    ).toBe(false);
  });
});

describe("replySchema", () => {
  it("recorta y permite vacío para quitar la respuesta", () => {
    expect(replySchema.parse({ reviewId: id, reply: "  Gracias " }).reply).toBe(
      "Gracias",
    );
    expect(replySchema.parse({ reviewId: id, reply: "" }).reply).toBe("");
    expect(
      replySchema.safeParse({ reviewId: id, reply: "a".repeat(2001) }).success,
    ).toBe(false);
  });
});
