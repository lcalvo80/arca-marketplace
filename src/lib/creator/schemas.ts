import { z } from "@/lib/zod";

/** Formularios del panel del creador. Mismos límites que la base de datos. */

export const PLACEHOLDER_TITLE = "Artefacto sin título";
export const MIN_PAID_CENTS = 100;
export const MAX_PRICE_CENTS = 100_000_000;
export const MAX_TAGS = 10;

const SEMVER = /^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})$/;

/** «Panel de Ventas 2.0» → «panel-de-ventas-2-0». */
export function slugify(text: string): string {
  const slug = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
  return slug || "artefacto";
}

/** Etiquetas escritas con comas → lista limpia, sin repetidos, como mucho 10. */
export function parseTags(raw: string): string[] {
  const tags = raw
    .split(",")
    .map((t) =>
      t
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^\p{L}\p{N}-]/gu, "")
        .slice(0, 30),
    )
    .filter((t) => t.length >= 2);
  return [...new Set(tags)].slice(0, MAX_TAGS);
}

/** «12,50» o «12.5» → 1250 céntimos. null si no es un importe válido. */
export function parsePriceToCents(raw: string): number | null {
  const clean = raw
    .trim()
    .replace(/\s|€|\$/g, "")
    .replace(",", ".");
  if (clean === "") return 0;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, frac = ""] = clean.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function isSemver(v: string): boolean {
  return SEMVER.test(v);
}

export function compareSemver(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

/** Siguiente versión sugerida: 1.2.3 → 1.3.0. Sin versiones → 1.0.0. */
export function nextVersion(versions: readonly string[]): string {
  const valid = versions.filter(isSemver).sort(compareSemver);
  const last = valid.at(-1);
  if (!last) return "1.0.0";
  const [major, minor] = last.split(".").map(Number);
  return `${major}.${minor + 1}.0`;
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Como mucho ${max} caracteres.`)
    .optional()
    .transform((v) => v || null);

export const detailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "El título necesita al menos 3 caracteres.")
    .max(80, "Como mucho 80 caracteres."),
  tagline: optionalText(140),
  descriptionMd: optionalText(20000),
  categoryId: z.coerce.number().int().positive().nullable().catch(null),
  tags: z.string().max(400).transform(parseTags),
  requirementsMd: optionalText(5000),
  claudeShareUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === "" || /^https:\/\/\S+$/i.test(v),
      "El enlace debe empezar por https://.",
    )
    .transform((v) => v || null),
  instructionsMd: optionalText(20000),
});
export type DetailsInput = z.input<typeof detailsSchema>;
export type Details = z.output<typeof detailsSchema>;

export const pricingSchema = z.object({
  price: z
    .string()
    .transform((v, ctx) => {
      const cents = parsePriceToCents(v);
      if (cents === null) {
        ctx.addIssue({
          code: "custom",
          message: "Escribe un importe como 12 o 12,50.",
        });
        return z.NEVER;
      }
      return cents;
    })
    .refine(
      (c) => c === 0 || c >= MIN_PAID_CENTS,
      "El precio mínimo es 1 €, o 0 para ofrecerlo gratis.",
    )
    .refine((c) => c <= MAX_PRICE_CENTS, "El precio es demasiado alto."),
  // D05: en el lanzamiento solo se vende en euros.
  currency: z.literal("EUR").catch("EUR"),
  license: z.enum(["personal", "commercial"]).catch("personal"),
});
export type Pricing = z.output<typeof pricingSchema>;

export const versionSchema = z.object({
  version: z.string().trim().refine(isSemver, "Usa el formato 1.2.0."),
  changelogMd: z
    .string()
    .trim()
    .min(3, "Cuenta qué cambia en esta versión.")
    .max(5000, "Como mucho 5000 caracteres."),
  instructionsMd: optionalText(20000),
});

export const rejectionSchema = z
  .string()
  .trim()
  .min(10, "Explica el motivo con al menos 10 caracteres.")
  .max(1000, "Como mucho 1000 caracteres.");

/** Qué le falta a un artefacto para poder enviarlo a revisión. */
export type ReadinessInput = {
  title: string;
  tagline: string | null;
  descriptionMd: string | null;
  categoryId: number | null;
  coverPath: string | null;
  hasPackage: boolean;
};

export function missingForReview(a: ReadinessInput): string[] {
  const missing: string[] = [];
  if (!a.hasPackage) missing.push("Sube el paquete del artefacto.");
  if (a.title.trim() === PLACEHOLDER_TITLE || a.title.trim().length < 3)
    missing.push("Ponle un título.");
  if (!a.tagline?.trim()) missing.push("Escribe una frase que lo resuma.");
  if ((a.descriptionMd?.trim().length ?? 0) < 30)
    missing.push("Describe el artefacto (al menos 30 caracteres).");
  if (a.categoryId === null) missing.push("Elige una categoría.");
  if (!a.coverPath) missing.push("Sube una portada.");
  return missing;
}
