import { z } from "@/lib/zod";

/** Formularios del panel del creador. Mismos límites que la base de datos. */

export const PLACEHOLDER_TITLE = "Artefacto sin título";
/** Por debajo de 1,66 € la comisión no cubre lo que cobra Stripe (B-07). */
export const MIN_PAID_CENTS = 200;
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
    .max(max, `maxChars:${max}`)
    .optional()
    .transform((v) => v || null);

/*
 * Los mensajes de error de estos esquemas son códigos (C9): cada idioma los
 * traduce en el espacio «creatorErrors» con `creatorErrorText`. «maxChars:80»
 * lleva el límite tras los dos puntos.
 */
export const detailsSchema = z.object({
  title: z.string().trim().min(3, "titleMin").max(80, "maxChars:80"),
  tagline: optionalText(140),
  descriptionMd: optionalText(20000),
  categoryId: z.coerce.number().int().positive().nullable().catch(null),
  tags: z.string().max(400).transform(parseTags),
  requirementsMd: optionalText(5000),
  claudeShareUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https:\/\/\S+$/i.test(v), "httpsLink")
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
          message: "priceFormat",
        });
        return z.NEVER;
      }
      return cents;
    })
    .refine((c) => c === 0 || c >= MIN_PAID_CENTS, "priceMin")
    .refine((c) => c <= MAX_PRICE_CENTS, "priceMax"),
  // D05: en el lanzamiento solo se vende en euros.
  currency: z.literal("EUR").catch("EUR"),
  license: z.enum(["personal", "commercial"]).catch("personal"),
});
export type Pricing = z.output<typeof pricingSchema>;

export const versionSchema = z.object({
  version: z.string().trim().refine(isSemver, "versionFormat"),
  changelogMd: z
    .string()
    .trim()
    .min(3, "changelogMin")
    .max(5000, "maxChars:5000"),
  instructionsMd: optionalText(20000),
});

export const rejectionSchema = z
  .string()
  .trim()
  .min(10, "Explica el motivo con al menos 10 caracteres.")
  .max(1000, "Como mucho 1000 caracteres.");

/** Qué le falta a un artefacto para poder enviarlo a revisión (códigos de «creatorErrors»). */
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
  if (!a.hasPackage) missing.push("needPackage");
  if (a.title.trim() === PLACEHOLDER_TITLE || a.title.trim().length < 3)
    missing.push("needTitle");
  if (!a.tagline?.trim()) missing.push("needTagline");
  if ((a.descriptionMd?.trim().length ?? 0) < 30)
    missing.push("needDescription");
  if (a.categoryId === null) missing.push("needCategory");
  if (!a.coverPath) missing.push("needCover");
  return missing;
}
