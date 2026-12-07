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
        // Ayuda de los tests para construir zips.
        "src/lib/upload/test-zip.ts",
      ],
      thresholds: { lines: 70, functions: 70, branches: 70, statements: 70 },
    },
  },
});
