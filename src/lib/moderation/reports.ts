import { z } from "zod";

/*
 * Denuncias de productos (MOD-05). Motivos, validación del formulario y
 * etiquetas del panel. Las mismas reglas las repite la base de datos
 * (`create_report`); aquí se adelantan para dar el error sin ir al servidor.
 */

export const REPORT_REASONS = [
  "copyright",
  "trademark",
  "malware",
  "personal_data",
  "fraud",
  "illegal",
  "inappropriate",
  "broken",
  "other",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

/** Motivos que se revisan primero: pueden dañar a quien usa el producto. */
export const URGENT_REASONS: readonly ReportReason[] = [
  "malware",
  "personal_data",
  "illegal",
];

/** Motivos de propiedad intelectual: piden prueba o un detalle largo. */
export const IP_REASONS: readonly ReportReason[] = ["copyright", "trademark"];

export const DETAILS_MIN = 20;
export const DETAILS_MAX = 2000;
export const IP_DETAILS_MIN = 60;
export const EVIDENCE_MAX = 500;
export const DECISION_MIN = 10;

/** Etiquetas del panel de moderación (solo en español, como el resto del admin). */
export const REASON_LABEL: Record<ReportReason, string> = {
  copyright: "Derechos de autor",
  trademark: "Marca",
  malware: "Código dañino",
  personal_data: "Datos personales",
  fraud: "Engaño o fraude",
  illegal: "Contenido ilegal",
  inappropriate: "Contenido inapropiado",
  broken: "No funciona",
  other: "Otro",
};

export function reasonLabel(reason: string): string {
  return (REASON_LABEL as Record<string, string>)[reason] ?? reason;
}

const evidence = z
  .string()
  .trim()
  .max(EVIDENCE_MAX, `El enlace tiene como máximo ${EVIDENCE_MAX} caracteres.`)
  .refine((v) => v === "" || /^https:\/\/\S+$/i.test(v), {
    error: "El enlace de prueba debe empezar por https://",
  })
  .transform((v) => (v === "" ? undefined : v));

export const reportSchema = z
  .object({
    artifactId: z.uuid({ error: "Producto no encontrado." }),
    reason: z.enum(REPORT_REASONS, { error: "Elige un motivo." }),
    details: z
      .string()
      .trim()
      .min(
        DETAILS_MIN,
        `Explica qué pasa (al menos ${DETAILS_MIN} caracteres).`,
      )
      .max(
        DETAILS_MAX,
        `El detalle tiene como máximo ${DETAILS_MAX} caracteres.`,
      ),
    evidence,
  })
  .refine(
    (d) =>
      !IP_REASONS.includes(d.reason) ||
      d.evidence !== undefined ||
      d.details.length >= IP_DETAILS_MIN,
    {
      path: ["evidence"],
      error:
        "Para derechos de autor o marca, añade un enlace a la obra original o explica la infracción con más detalle.",
    },
  );

export type ReportInput = z.infer<typeof reportSchema>;

export const REPORT_DECISIONS = ["reviewing", "resolved", "dismissed"] as const;
export type ReportDecision = (typeof REPORT_DECISIONS)[number];

export const decisionSchema = z
  .object({
    reportId: z.uuid(),
    status: z.enum(REPORT_DECISIONS),
    note: z.string().trim().max(DETAILS_MAX),
    suspend: z.boolean(),
  })
  .refine((d) => d.status === "reviewing" || d.note.length >= DECISION_MIN, {
    path: ["note"],
    error: `Explica la decisión (al menos ${DECISION_MIN} caracteres): se envía a quien denunció y al creador.`,
  })
  .refine((d) => !(d.suspend && d.status === "dismissed"), {
    path: ["suspend"],
    error: "No se puede suspender un producto al descartar la denuncia.",
  });

export const liftSchema = z.object({
  artifactId: z.uuid(),
  reason: z
    .string()
    .trim()
    .min(
      DECISION_MIN,
      `Explica el motivo (al menos ${DECISION_MIN} caracteres).`,
    )
    .max(DETAILS_MAX),
});
