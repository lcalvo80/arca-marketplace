/** Datos generales del sitio. Nada de secretos aquí. */

function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (
    process.env.VERCEL_PROJECT_PRODUCTION_URL &&
    process.env.VERCEL_ENV === "production"
  ) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const siteConfig = {
  name: "Glivik",
  url: resolveSiteUrl(),
  tagline: "Artefactos de IA, listos para usar.",
  taglineEn: "Ready-made AI artifacts.",
  creatorTagline: "Construye una vez. Vende para siempre.",
  description:
    "Herramientas descargables para resolver tareas reales con tu cuenta de Claude: código, instrucciones y licencia. Marketplace independiente.",
  disclaimer:
    "Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.",
} as const;
