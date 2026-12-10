import type { Finding } from "@/lib/upload/findings";

/**
 * Lista de comprobación de una revisión. Las automáticas salen de los datos y
 * del análisis del paquete; las manuales las confirma quien revisa.
 */

export type CheckState = "ok" | "warn" | "fail";

export type Check = { label: string; state: CheckState; detail?: string };

export type ChecklistInput = {
  hasPackage: boolean;
  /** null si no se ha podido leer el paquete. */
  findings: Finding[] | null;
  hashMatches: boolean | null;
  /**
   * PKG-02: ¿el ZIP guardado es exactamente el que Glivik monta con su manifiesto?
   * null en paquetes anteriores a la V2.0, que no llevan manifiesto.
   */
  manifestOk?: boolean | null;
  /**
   * MOD-03: ¿hay combinaciones definidas y alguna prueba superada de esta
   * versión? Sin combinaciones (D02) solo es un aviso.
   */
  compat?: { configured: boolean; tested: boolean };
  hasCover: boolean;
  hasDemo: boolean;
  descriptionLength: number;
  priceCents: number;
};

export const MANUAL_CHECKS = [
  "La demo funciona y hace lo que promete la descripción.",
  "No suplanta a nadie ni usa marcas o logos ajenos (incluidos los de Claude o Anthropic).",
  "No hay contenido ilegal, engañoso, para adultos o que pida datos personales.",
  "Las capturas corresponden al artefacto.",
  "Si toca salud, finanzas, temas legales o datos personales: revisado con más cuidado y con su aviso visible en la ficha y en el artefacto.",
  "El precio y la licencia son razonables para lo que ofrece.",
] as const;

/** PKG-02: solo aparece cuando se ha podido analizar el paquete. */
function manifestCheck(manifestOk: boolean | null | undefined): Check[] {
  if (manifestOk === undefined) return [];
  const label = "Manifiesto v1 coherente con el paquete";
  if (manifestOk === null)
    return [
      {
        label,
        state: "warn",
        detail: "Paquete anterior a la V2.0: no lleva manifiesto.",
      },
    ];
  return manifestOk
    ? [{ label, state: "ok" }]
    : [
        {
          label,
          state: "fail",
          detail:
            "El manifiesto no describe los archivos del paquete o no lo generó Glivik.",
        },
      ];
}

function compatCheck(compat: ChecklistInput["compat"]): Check[] {
  if (!compat) return [];
  const label = "Prueba funcional registrada";
  if (!compat.configured)
    return [
      {
        label,
        state: "warn",
        detail:
          "No hay combinaciones de compatibilidad definidas (decisión D02).",
      },
    ];
  return compat.tested
    ? [{ label, state: "ok" }]
    : [
        {
          label,
          state: "fail",
          detail:
            "Registra al menos una prueba superada de esta versión en Compatibilidad.",
        },
      ];
}

export function reviewChecklist(input: ChecklistInput): Check[] {
  const blocking = input.findings?.filter((f) => f.severity === "block") ?? [];
  const warnings = input.findings?.filter((f) => f.severity === "warn") ?? [];
  return [
    {
      label: "Paquete subido",
      state: input.hasPackage ? "ok" : "fail",
    },
    {
      label: "Análisis del paquete",
      state:
        input.findings === null
          ? "fail"
          : blocking.length > 0
            ? "fail"
            : warnings.length > 0
              ? "warn"
              : "ok",
      detail:
        input.findings === null
          ? "No se ha podido leer el paquete."
          : blocking.length > 0
            ? `${blocking.length} problema(s) que impiden aprobarlo.`
            : warnings.length > 0
              ? `${warnings.length} aviso(s): revísalos a mano.`
              : "Sin avisos.",
    },
    {
      label: "El paquete no ha cambiado desde que se subió",
      state:
        input.hashMatches === null ? "warn" : input.hashMatches ? "ok" : "fail",
      detail:
        input.hashMatches === null
          ? "No se ha podido comprobar."
          : input.hashMatches
            ? undefined
            : "La huella (SHA-256) no coincide con la registrada.",
    },
    ...manifestCheck(input.manifestOk),
    ...compatCheck(input.compat),
    { label: "Portada", state: input.hasCover ? "ok" : "fail" },
    {
      label: "Demo para probarlo",
      state: input.hasDemo ? "ok" : "warn",
      detail: input.hasDemo
        ? undefined
        : "Es opcional, pero sin demo no se puede probar.",
    },
    {
      label: "Descripción suficiente",
      state: input.descriptionLength >= 40 ? "ok" : "warn",
      detail: `${input.descriptionLength} caracteres.`,
    },
    {
      label: "Precio válido",
      state: input.priceCents === 0 || input.priceCents >= 100 ? "ok" : "fail",
    },
  ];
}

/** Se puede aprobar si ninguna comprobación automática falla. */
export function canApprove(checks: readonly Check[]): boolean {
  return checks.every((c) => c.state !== "fail");
}
