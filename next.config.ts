import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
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
  // El analizador de paquetes se lee del disco al ejecutarse (MOD-01).
  outputFileTracingIncludes: {
    "/*/dashboard/**": ["./.analizador/analizador.mjs"],
    "/api/cron/subidas": ["./.analizador/analizador.mjs"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Sentry: al construir sube los mapas del código a Sentry para leer los
// errores con su archivo y línea reales. Solo actúa con SENTRY_AUTH_TOKEN
// (variable de entorno de Vercel, nunca en el código); los mapas no se
// publican en la web. Sin token, la construcción sigue igual.
export default withSentryConfig(withNextIntl(nextConfig), {
  org: "arca-wf",
  project: "arca-marketplace",
  sentryUrl: "https://de.sentry.io",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  telemetry: false,
  widenClientFileUpload: true,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
});
