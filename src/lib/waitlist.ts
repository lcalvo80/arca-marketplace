import { z } from "@/lib/zod";
import { emailSchema } from "@/lib/auth/schemas";

export const waitlistSchema = z.object({
  email: emailSchema,
  role: z.enum(["buyer", "creator", "both"]).catch("both"),
});

export type WaitlistState =
  | { status: "idle" }
  | { status: "ok"; message: string; role: "buyer" | "creator" | "both" }
  | { status: "error"; message: string };

export const WAITLIST_TAG = "waitlist";

const SOURCES = ["home", "waitlist", "creators"] as const;
export type WaitlistSource = (typeof SOURCES)[number];

/** Página desde la que se apunta (solo valores conocidos). */
export function waitlistSource(value: unknown): WaitlistSource {
  return SOURCES.find((s) => s === value) ?? "home";
}

/* Encuesta corta tras apuntarse (C27 · T28). Anónima: no lleva el correo. */

/** Las siete categorías del catálogo inicial (PRO-04), igual que en la base de datos. */
export const SURVEY_CATEGORIES = [
  "productividad",
  "negocios",
  "automatizacion",
  "educacion",
  "diseno",
  "desarrollo",
  "utilidades",
] as const;
export type SurveyCategory = (typeof SURVEY_CATEGORIES)[number];

/** Cuánto pagaría por una herramienta, en tramos de euros. */
export const SURVEY_PRICES = [
  "gratis",
  "hasta_5",
  "5_15",
  "15_30",
  "mas_30",
] as const;
export type SurveyPrice = (typeof SURVEY_PRICES)[number];

export const SURVEY_COMMENT_MAX = 500;

export const surveySchema = z.object({
  role: z.enum(["buyer", "creator", "both"]).catch("both"),
  categories: z
    .array(z.string())
    .transform((list) => SURVEY_CATEGORIES.filter((c) => list.includes(c))),
  price: z.enum(SURVEY_PRICES),
  comment: z
    .string()
    .trim()
    .max(SURVEY_COMMENT_MAX)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .catch(null),
});

export type SurveyState =
  | { status: "idle" }
  | { status: "ok"; message: string }
  | { status: "error"; message: string };

export type SurveySummary = {
  total: number;
  roles: Partial<Record<"buyer" | "creator" | "both", number>>;
  prices: Partial<Record<SurveyPrice, number>>;
  categories: Partial<Record<SurveyCategory, number>>;
  comments: { comment: string; created_at: string }[];
};

const count = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;

function counts<K extends string>(
  value: unknown,
  keys: readonly K[],
): Partial<Record<K, number>> {
  const src =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const out: Partial<Record<K, number>> = {};
  for (const k of keys) if (count(src[k]) > 0) out[k] = count(src[k]);
  return out;
}

/** Lee el resumen que devuelve waitlist_survey_summary(), sin fiarse de su forma. */
export function parseSurveySummary(value: unknown): SurveySummary {
  const src =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const comments = Array.isArray(src.comments) ? src.comments : [];
  return {
    total: count(src.total),
    roles: counts(src.roles, ["buyer", "creator", "both"] as const),
    prices: counts(src.prices, SURVEY_PRICES),
    categories: counts(src.categories, SURVEY_CATEGORIES),
    comments: comments.flatMap((c) =>
      c &&
      typeof c === "object" &&
      typeof (c as Record<string, unknown>).comment === "string" &&
      typeof (c as Record<string, unknown>).created_at === "string"
        ? [
            {
              comment: (c as { comment: string }).comment,
              created_at: (c as { created_at: string }).created_at,
            },
          ]
        : [],
    ),
  };
}
