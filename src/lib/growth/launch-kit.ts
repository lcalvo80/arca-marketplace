import { formatPrice, type Currency } from "@/lib/format";
import { shareUrl } from "@/lib/share";

/*
 * Kit de lanzamiento: lo que el creador necesita para anunciar un artefacto
 * aprobado. Imágenes en los formatos del SPEC y textos listos para pegar, con
 * enlaces UTM para saber de qué red llegan las visitas.
 */

export const KIT_FORMATS = [
  {
    format: "square",
    label: "Cuadrada · 1080 × 1080",
    hint: "Instagram, LinkedIn",
  },
  { format: "portrait", label: "Vertical · 1080 × 1350", hint: "Instagram" },
  { format: "x", label: "Horizontal · 1200 × 675", hint: "X" },
] as const;

export type KitFormat = (typeof KIT_FORMATS)[number]["format"];

export function isKitFormat(value: string): value is KitFormat {
  return KIT_FORMATS.some((f) => f.format === value);
}

type KitInput = {
  title: string;
  tagline: string | null;
  slug: string;
  priceCents: number;
  currency: Currency;
  siteUrl: string;
};

function link(input: KitInput, source: "x" | "linkedin"): string {
  const url = new URL(
    shareUrl(
      `${input.siteUrl.replace(/\/$/, "")}/a/${input.slug}`,
      `launch-${input.slug}`,
    ),
  );
  url.searchParams.set("utm_source", source);
  return url.toString();
}

/** Textos para X (≤ 280 caracteres contando el enlace como 23) y LinkedIn. */
export function launchTexts(input: KitInput): { x: string; linkedin: string } {
  const price =
    input.priceCents === 0
      ? "gratis"
      : formatPrice(input.priceCents, input.currency);
  const pitch = input.tagline?.trim() || "";
  const sentence = pitch && !/[.!?…]$/.test(pitch) ? `${pitch}.` : pitch;
  const xLink = link(input, "x");
  // X cuenta cualquier enlace como 23 caracteres.
  const xBudget = 280 - 23 - 2;
  let x = `Acabo de publicar «${input.title}» en Arca${sentence ? `: ${sentence}` : "."} Pruébalo (${price}) 👇`;
  if (x.length > xBudget) x = `${x.slice(0, xBudget - 1)}…`;
  const linkedin = [
    `He publicado «${input.title}» en Arca, el mercado de artefactos de IA listos para usar.`,
    pitch ? `\n${pitch}` : "",
    `\nPuedes probarlo antes de conseguirlo (${price}):`,
    link(input, "linkedin"),
  ]
    .filter(Boolean)
    .join("\n");
  return { x: `${x}\n\n${xLink}`, linkedin };
}
