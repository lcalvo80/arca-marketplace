import { defineConfig, devices } from "@playwright/test";

// Pruebas del catálogo piloto D01–D05: abren cada artifact.html desde disco
// (file://), sin servidor ni red. Antes hay que generarlos: `pnpm demos:build`.
export default defineConfig({
  testDir: "./demos/pruebas",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    locale: "es-ES",
    trace: "off",
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : undefined,
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "escritorio",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "movil-390",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
});
