/** Formatos de imagen para redes (Anexo A.5 de la especificación). */
export const socialFormats = {
  og: { width: 1200, height: 630, label: "Open Graph (enlaces)" },
  square: { width: 1080, height: 1080, label: "Post cuadrado" },
  portrait: { width: 1080, height: 1350, label: "Post vertical" },
  story: { width: 1080, height: 1920, label: "Story / Reel" },
  x: { width: 1200, height: 675, label: "Post en X" },
  linkedin: { width: 1200, height: 627, label: "Post en LinkedIn" },
  "x-banner": { width: 1500, height: 500, label: "Banner de X" },
  "linkedin-banner": { width: 1584, height: 396, label: "Banner de LinkedIn" },
  avatar: { width: 400, height: 400, label: "Avatar de perfil" },
} as const;

export type SocialFormat = keyof typeof socialFormats;

export function isSocialFormat(value: string): value is SocialFormat {
  return Object.hasOwn(socialFormats, value);
}
