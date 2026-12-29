/** Datos generales del sitio. Nada de secretos aquí. */

type SiteEnv = Partial<
  Record<
    | "NEXT_PUBLIC_SITE_URL"
    | "VERCEL_ENV"
    | "VERCEL_PROJECT_PRODUCTION_URL"
    | "VERCEL_BRANCH_URL"
    | "VERCEL_URL",
    string
  >
>;

// Cada variable por su nombre: así Next.js también las sustituye fuera del servidor.
function readEnv(): SiteEnv {
  return {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    VERCEL_ENV: process.env.VERCEL_ENV,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    VERCEL_BRANCH_URL: process.env.VERCEL_BRANCH_URL,
    VERCEL_URL: process.env.VERCEL_URL,
  };
}

/**
 * Dirección pública de la web. En las versiones de prueba de Vercel se usa
 * la dirección estable de la rama (…-git-dev-…), que es la que abre la gente:
 * la del despliegue concreto (…-fzpivm3ag-…) es otra web para el navegador,
 * y quien vuelve de Stripe a ella llega sin la sesión iniciada.
 */
export function resolveSiteUrl(env: SiteEnv = readEnv()): string {
  if (env.NEXT_PUBLIC_SITE_URL) return env.NEXT_PUBLIC_SITE_URL;
  if (env.VERCEL_PROJECT_PRODUCTION_URL && env.VERCEL_ENV === "production") {
    return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (env.VERCEL_BRANCH_URL) return `https://${env.VERCEL_BRANCH_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return "http://localhost:3000";
}

/**
 * Copia pública de las imágenes de marca para quien no puede leer las
 * versiones de prueba (están protegidas), como Stripe: el repositorio es
 * público y `dev` siempre tiene las últimas.
 */
export const BRAND_ASSETS_FALLBACK_URL =
  "https://raw.githubusercontent.com/lcalvo80/arca-marketplace/dev/public/brand";

/** Carpeta pública `/brand`: la de la web en producción; si no, la copia pública. */
export function resolveBrandAssetsUrl(env: SiteEnv = readEnv()): string {
  return env.VERCEL_ENV === "production"
    ? `${resolveSiteUrl(env).replace(/\/$/, "")}/brand`
    : BRAND_ASSETS_FALLBACK_URL;
}

export const siteConfig = {
  name: "Glivik",
  url: resolveSiteUrl(),
  brandAssetsUrl: resolveBrandAssetsUrl(),
  tagline: "Artefactos de IA, listos para usar.",
  taglineEn: "Ready-made AI artifacts.",
  creatorTagline: "Construye una vez. Vende para siempre.",
  description:
    "Herramientas descargables para resolver tareas reales con tu cuenta de Claude: código, instrucciones y licencia. Marketplace independiente.",
  disclaimer:
    "Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.",
} as const;
