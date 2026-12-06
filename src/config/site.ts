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
  name: "Arca",
  url: resolveSiteUrl(),
  tagline: "Artefactos de IA, listos para usar.",
  taglineEn: "Ready-made AI artifacts.",
  creatorTagline: "Construye una vez. Vende para siempre.",
  description:
    "El marketplace de artefactos de IA: apps, dashboards, herramientas y plantillas listas para usar. Pruébalos antes de comprar.",
  disclaimer:
    "Arca no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.",
} as const;
