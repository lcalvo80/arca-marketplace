import { defineConfig, devices } from "@playwright/test";

// En CI se pasa la URL del despliegue de Vercel en BASE_URL.
// En local se levanta la app con `pnpm build && pnpm start`.
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    // Navegador en español: la web elige el idioma por Accept-Language.
    locale: "es-ES",
    trace: "off",
    // Opcional: navegador ya instalado en la máquina (p. ej. contenedores sin descarga).
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : undefined,
    screenshot: "only-on-failure",
    video: process.env.CI ? "retain-on-failure" : "off",
    // Permite pasar la protección de despliegues de Vercel en previews y dev.
    extraHTTPHeaders: bypass
      ? {
          "x-vercel-protection-bypass": bypass,
          "x-vercel-set-bypass-cookie": "true",
        }
      : undefined,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "pnpm start",
        url: "http://localhost:3000/api/health",
        reuseExistingServer: true,
      },
});
