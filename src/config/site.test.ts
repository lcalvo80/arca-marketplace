import { describe, expect, it } from "vitest";
import {
  BRAND_ASSETS_FALLBACK_URL,
  resolveBrandAssetsUrl,
  resolveSiteUrl,
} from "./site";

describe("resolveSiteUrl", () => {
  it("usa la dirección configurada si existe", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_SITE_URL: "https://glivik.com",
        VERCEL_BRANCH_URL: "app-git-dev.vercel.app",
      }),
    ).toBe("https://glivik.com");
  });

  it("en producción usa la dirección de producción", () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "glivik.com",
        VERCEL_BRANCH_URL: "app-git-main.vercel.app",
        VERCEL_URL: "app-abc123.vercel.app",
      }),
    ).toBe("https://glivik.com");
  });

  it("en una versión de prueba vuelve a la dirección estable de la rama, no a la del despliegue", () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: "preview",
        VERCEL_PROJECT_PRODUCTION_URL: "glivik.com",
        VERCEL_BRANCH_URL: "app-git-dev.vercel.app",
        VERCEL_URL: "app-abc123.vercel.app",
      }),
    ).toBe("https://app-git-dev.vercel.app");
  });

  it("sin rama usa la del despliegue, y en local localhost", () => {
    expect(resolveSiteUrl({ VERCEL_URL: "app-abc123.vercel.app" })).toBe(
      "https://app-abc123.vercel.app",
    );
    expect(resolveSiteUrl({})).toBe("http://localhost:3000");
  });
});

describe("resolveBrandAssetsUrl", () => {
  it("en producción usa la carpeta /brand de la web", () => {
    expect(
      resolveBrandAssetsUrl({
        VERCEL_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "https://glivik.com/",
      }),
    ).toBe("https://glivik.com/brand");
  });

  it("fuera de producción usa la copia pública, que Stripe sí puede leer", () => {
    for (const env of [
      { VERCEL_ENV: "preview", VERCEL_BRANCH_URL: "app-git-dev.vercel.app" },
      {},
    ]) {
      expect(resolveBrandAssetsUrl(env)).toBe(BRAND_ASSETS_FALLBACK_URL);
    }
  });
});
