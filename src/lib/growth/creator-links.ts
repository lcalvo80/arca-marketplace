/*
 * Enlaces y kit de promoción del creador (V14; GTM-03). Cada enlace lleva UTM
 * con el canal donde se comparte, para medir de dónde llegan las visitas sin
 * cookies (los UTM los recoge la analítica con consentimiento y la lista de
 * espera). Sin dependencias de servidor para poder probarlo.
 */

export const CHANNELS = [
  { id: "x", label: "X" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "instagram", label: "Instagram" },
  { id: "youtube", label: "YouTube" },
  { id: "tiktok", label: "TikTok" },
  { id: "newsletter", label: "Newsletter" },
  { id: "web", label: "Tu web o blog" },
  { id: "community", label: "Comunidad (Discord, foro…)" },
] as const;

export type Channel = (typeof CHANNELS)[number]["id"];

export function isChannel(value: string): value is Channel {
  return CHANNELS.some((c) => c.id === value);
}

/** Medio fijo para distinguir lo que comparten los creadores de lo demás. */
export const CREATOR_MEDIUM = "creator";

/** Nombre de campaña seguro para UTM: minúsculas, números y guiones. */
export function campaignSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

function base(siteUrl: string): string {
  return siteUrl.replace(/\/$/, "");
}

export type LinkTarget =
  { kind: "profile"; username: string } | { kind: "artifact"; slug: string };

export function targetPath(target: LinkTarget): string {
  return target.kind === "profile"
    ? `/c/${encodeURIComponent(target.username)}`
    : `/a/${encodeURIComponent(target.slug)}`;
}

/**
 * Enlace para compartir: utm_source = canal, utm_medium = creator y
 * utm_campaign = la campaña escrita o, si no hay, el perfil o el producto.
 */
export function creatorLink(input: {
  siteUrl: string;
  target: LinkTarget;
  channel: Channel;
  campaign?: string;
}): string {
  const url = new URL(`${base(input.siteUrl)}${targetPath(input.target)}`);
  const fallback =
    input.target.kind === "profile"
      ? `perfil-${input.target.username}`
      : input.target.slug;
  url.searchParams.set("utm_source", input.channel);
  url.searchParams.set("utm_medium", CREATOR_MEDIUM);
  url.searchParams.set(
    "utm_campaign",
    campaignSlug(input.campaign ?? "") || campaignSlug(fallback),
  );
  return url.toString();
}

/** Ruta pública de la insignia «Disponible en Glivik». */
export const BADGE_PATH = "/brand/disponible-en-glivik.svg";

/** Código para pegar la insignia en una web (HTML) o en un README (Markdown). */
export function badgeSnippets(input: { siteUrl: string; username: string }): {
  html: string;
  markdown: string;
} {
  const link = creatorLink({
    siteUrl: input.siteUrl,
    target: { kind: "profile", username: input.username },
    channel: "web",
    campaign: "insignia",
  });
  const img = `${base(input.siteUrl)}${BADGE_PATH}`;
  const alt = "Disponible en Glivik";
  return {
    html: `<a href="${link}"><img src="${img}" alt="${alt}" width="180" height="48"></a>`,
    markdown: `[![${alt}](${img})](${link})`,
  };
}

/** Textos para presentar el perfil del creador en X y LinkedIn. */
export function profileTexts(input: {
  siteUrl: string;
  username: string;
  published: number;
  /** Idioma del texto (C9). Por defecto, español. */
  locale?: "es" | "en";
}): { x: string; linkedin: string } {
  const target = { kind: "profile", username: input.username } as const;
  const x = creatorLink({ siteUrl: input.siteUrl, target, channel: "x" });
  const linkedin = creatorLink({
    siteUrl: input.siteUrl,
    target,
    channel: "linkedin",
  });
  if (input.locale === "en") {
    const items =
      input.published === 1
        ? "my artifact"
        : input.published > 1
          ? `my ${input.published} artifacts`
          : "my artifacts";
    return {
      x: `You can now find ${items} made with AI on my Glivik profile 👇\n${x}`,
      linkedin: [
        `I've opened my creator profile on Glivik, a marketplace for ready-to-use artifacts made with AI.`,
        ``,
        `You'll find ${items} there, with screenshots, requirements and a clear license before you get them.`,
        ``,
        linkedin,
      ].join("\n"),
    };
  }
  const what =
    input.published === 1
      ? "mi artefacto"
      : input.published > 1
        ? `mis ${input.published} artefactos`
        : "mis artefactos";
  return {
    x: `Ya puedes encontrar ${what} hechos con IA en mi perfil de Glivik 👇\n${x}`,
    linkedin: [
      `He abierto mi perfil de creador en Glivik, un mercado de artefactos hechos con IA y listos para usar.`,
      ``,
      `Allí están ${what}, con capturas, requisitos y licencia claros antes de conseguirlos.`,
      ``,
      linkedin,
    ].join("\n"),
  };
}
