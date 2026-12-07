import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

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
        "/login",
        "/library",
        "/dashboard",
        "/admin",
        "/onboarding",
      ],
    },
    sitemap: new URL("/sitemap.xml", siteConfig.url).toString(),
  };
}
