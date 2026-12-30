import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    // next-intl importa `next/navigation` sin extensión: Vite debe procesarlo.
    server: { deps: { inline: ["next-intl"] } },
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts"],
      exclude: [
        "src/lib/**/*.test.ts",
        // Adaptadores finos sobre Supabase y Next (cookies, red): se prueban con E2E.
        "src/lib/supabase/{server,session,proxy}.ts",
        "src/lib/supabase/database.types.ts",
        // Consultas del catálogo: solo traducen a llamadas de Supabase; se
        // prueban contra la base real (supabase/tests) y con E2E.
        "src/lib/supabase/public.ts",
        "src/lib/catalog/queries.ts",
        "src/lib/creator/{queries,storage-read}.ts",
        "src/lib/admin/queries.ts",
        // Adaptadores de pago sobre Supabase y la API de Stripe: la lógica que
        // deciden (webhook, parámetros del pago) está en archivos probados aparte,
        // y lo que escriben, en las funciones de supabase/tests/04_pagos.sql.
        "src/lib/supabase/admin.ts",
        "src/lib/stripe/{client,connect,webhook-deps}.ts",
        "src/lib/purchase/{state,orders}.ts",
        "src/lib/library/queries.ts",
        "src/lib/community/queries.ts",
        "src/lib/email/notify.ts",
        "src/lib/growth/queries.ts",
        "src/lib/growth/referral.ts",
        // Análisis aislado: conexión con Supabase y programa que se empaqueta
        // aparte (se prueba ejecutándolo, en scanner/run.test.ts).
        "src/lib/scanner/{deps,entry}.ts",
        // Ayuda de los tests para construir zips.
        "src/lib/upload/test-zip.ts",
      ],
      thresholds: { lines: 70, functions: 70, branches: 70, statements: 70 },
    },
  },
});
