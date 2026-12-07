import { z } from "zod";

export const REVIEW_MAX = 2000;

/** Valoración: estrellas obligatorias (1–5) y comentario opcional. */
export const reviewSchema = z.object({
  artifactId: z.uuid(),
  rating: z.coerce
    .number({ error: "Elige de 1 a 5 estrellas." })
    .int("Elige de 1 a 5 estrellas.")
    .min(1, "Elige de 1 a 5 estrellas.")
    .max(5, "Elige de 1 a 5 estrellas."),
  body: z
    .string()
    .trim()
    .max(REVIEW_MAX, `Máximo ${REVIEW_MAX} caracteres.`)
    .transform((v) => (v === "" ? null : v)),
});

/** Respuesta del creador. Vacía = quitar la respuesta. */
export const replySchema = z.object({
  reviewId: z.uuid(),
  reply: z.string().trim().max(REVIEW_MAX, `Máximo ${REVIEW_MAX} caracteres.`),
});
