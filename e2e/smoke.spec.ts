import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("la API de salud responde ok", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBeTruthy();
  expect(await res.json()).toMatchObject({ status: "ok" });
});

test("la home carga con su titular", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Artefactos de IA",
  );
});

test("el manifiesto PWA y los iconos están disponibles", async ({
  request,
}) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBeTruthy();
  expect((await manifest.json()).name).toContain("Arca");
  for (const path of [
    "/icon.svg",
    "/favicon.ico",
    "/apple-icon.png",
    "/brand/icon-512.png",
  ]) {
    expect((await request.get(path)).ok(), path).toBeTruthy();
  }
});

test("las plantillas de redes devuelven PNG", async ({ request }) => {
  const res = await request.get("/brand/social/square?title=Hola");
  expect(res.ok()).toBeTruthy();
  expect(res.headers()["content-type"]).toContain("image/png");
  expect((await request.get("/brand/social/gigante")).status()).toBe(404);
});

for (const colorScheme of ["dark", "light"] as const) {
  test.describe(`modo ${colorScheme}`, () => {
    test.use({ colorScheme });

    for (const path of ["/", "/brand", "/press", "/login"]) {
      test(`${path} sin errores de JavaScript ni de accesibilidad (WCAG 2.2 AA)`, async ({
        page,
      }) => {
        const errors: string[] = [];
        page.on("pageerror", (err) => errors.push(err.message));
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await expect(page.locator("html")).toHaveClass(new RegExp(colorScheme));
        expect(errors, "errores de JavaScript en el navegador").toEqual([]);
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(results.violations).toEqual([]);
      });
    }
  });
}

test("la paleta de comandos se abre con Ctrl+K y navega", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Atajo de teclado solo en escritorio");
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByPlaceholder("Escribe un comando o busca…").fill("marca");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/brand$/);
});

test.describe("acceso", () => {
  for (const path of [
    "/library",
    "/dashboard",
    "/admin",
    "/onboarding/creador",
  ]) {
    test(`${path} sin sesión redirige al login y recuerda la ruta`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page).toHaveURL(
        new RegExp(`/login\\?next=${encodeURIComponent(path)}$`),
      );
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Entra en Arca",
      );
    });
  }

  test("el login valida el email antes de enviar", async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Email").fill("no-es-un-email");
    await page
      .getByRole("button", { name: "Enviarme un enlace para entrar" })
      .click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Escribe un email válido." }),
    ).toBeVisible();
  });

  test("la cabecera muestra «Entrar» sin sesión", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("el callback sin código vuelve al login con aviso", async ({ page }) => {
    await page.goto("/auth/callback?next=//evil.com");
    await expect(page).toHaveURL(/\/login\?error=callback$/);
  });
});
