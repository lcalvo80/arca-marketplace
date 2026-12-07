import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { observabilityOrigins } from "./src/lib/observability/config";
import { securityHeaders } from "./src/lib/security/headers";

// Mensajes y formato por idioma: src/i18n/request.ts.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  // Cabeceras de seguridad en todo menos /preview, que lleva su propia CSP
  // (sandbox) para poder mostrarse dentro de la ficha.
  async headers() {
    return [
      {
        source: "/((?!preview/).*)",
        headers: securityHeaders({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
          vercelEnv: process.env.VERCEL_ENV,
          dev: process.env.NODE_ENV === "development",
          // Sentry y PostHog solo entran en la CSP si tienen clave.
          extra: observabilityOrigins({
            sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
            posthogKey: process.env.NEXT_PUBLIC_POSTHOG_KEY,
            posthogHost: process.env.NEXT_PUBLIC_POSTHOG_HOST,
          }),
        }),
      },
    ];
  },
  images: {
    // Portadas, capturas y avatares de Supabase Storage (buckets públicos).
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
