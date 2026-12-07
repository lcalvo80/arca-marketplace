import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { LOCALES, withLocale } from "@/lib/i18n/locale";

const PRIVATE = [
  "/login",
  "/library",
  "/pedidos",
  "/favoritos",
  "/comprar",
  "/dashboard",
  "/admin",
  "/onboarding",
];

/**
 * Solo producción se indexa: las vistas previas de Vercel y local quedan fuera
 * para no competir con la web real en los buscadores.
 */
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/preview/",
        "/auth/",
        // Zonas privadas, en todos los idiomas (/es/…, /en/…).
        ...LOCALES.flatMap((l) => PRIVATE.map((path) => withLocale(l, path))),
      ],
    },
    sitemap: new URL("/sitemap.xml", siteConfig.url).toString(),
  };
}
