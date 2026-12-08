import { expect, test } from "@playwright/test";
import {
  admin,
  ensureUser,
  sessionsEnabled,
  signIn,
  uniqueEmail,
} from "./support/supabase";

/*
 * Flujos con sesión real (checklist de producción, punto 1). Necesitan un
 * Supabase de pruebas: en CI lo levanta el trabajo `e2e-sesiones`; en local,
 * `supabase start` y las variables E2E_SUPABASE_* (ver docs/operaciones.md).
 * Sin él, se saltan.
 */
test.skip(!sessionsEnabled, "Sin Supabase de pruebas (E2E_SUPABASE_URL)");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

test.describe("catálogo con datos (V2.0)", () => {
  test("cada categoría tiene su página con sus herramientas (CAT-01)", async ({
    page,
  }) => {
    await page.goto("/es/categories");
    await page.getByRole("link", { name: "Productividad" }).click();
    await expect(page).toHaveURL(/\/categories\/productividad$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Productividad" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Planificador semanal/ }).first(),
    ).toBeVisible();
  });

  test("la ficha no ejecuta la demo y muestra su ficha técnica (SEC-02, CAT-04)", async ({
    page,
  }) => {
    await page.goto("/es/a/planificador-semanal");
    await expect(
      page.getByRole("heading", { name: "Ficha del producto" }),
    ).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
  });
});

test.describe("comprador", () => {
  test("consigue un artefacto gratis y lo ve en su biblioteca", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("comprador", info.project.name);
    await ensureUser(email);
    await signIn(context, email, BASE);

    await page.goto("/es/a/planificador-semanal");
    await page
      .getByRole("button", { name: "Conseguir gratis" })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/conseguido=1/);

    await page.goto("/es/library");
    await expect(
      page.getByRole("heading", { name: "Planificador semanal" }),
    ).toBeVisible();
    // La licencia en PDF se descarga con la sesión.
    const pdf = await page.request.get(
      (await page
        .getByRole("link", { name: /licencia/i })
        .first()
        .getAttribute("href")) ?? "",
    );
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
  });

  test("no entra en el panel de creador ni en el admin", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("curioso", info.project.name);
    await ensureUser(email);
    await signIn(context, email, BASE);
    await page.goto("/es/admin");
    await expect(page).not.toHaveURL(/\/admin/);
    await page.goto("/es/dashboard");
    await expect(page).not.toHaveURL(/\/es\/dashboard$/);
  });
});

test.describe("creador", () => {
  test("acepta el acuerdo y llega a su panel", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("nueva-creadora", info.project.name);
    await ensureUser(email);
    await signIn(context, email, BASE);

    await page.goto("/es/onboarding/creador");
    await page.getByLabel("He leído y acepto el acuerdo de creador.").check();
    await page.locator("form").getByRole("button").last().click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("admin", () => {
  test("rechaza con motivo un artefacto pendiente", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("admin", info.project.name);
    const creator = await ensureUser(
      uniqueEmail("creador", info.project.name),
      "creator",
    );
    await ensureUser(email, "admin");
    const slug = `pendiente-${info.project.name}-${Date.now()}`;
    const { data: artifact, error } = await admin()
      .from("artifacts")
      .insert({
        creator_id: creator,
        slug,
        title: `Pendiente ${info.project.name}`,
        tagline: "Para la prueba de moderación",
        status: "pending_review",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    await signIn(context, email, BASE);

    await page.goto(`/es/admin/revision/${artifact.id}`);
    await page
      .getByLabel("Motivo del rechazo")
      .fill("Falta la descripción de lo que hace el artefacto.");
    await page.getByRole("button", { name: "Rechazar" }).click();
    await expect(page).toHaveURL(/revisado=rechazado/);

    const { data } = await admin()
      .from("artifacts")
      .select("status, rejection_reason")
      .eq("id", artifact.id)
      .single();
    expect(data?.status).toBe("rejected");
    expect(data?.rejection_reason).toContain("Falta la descripción");
  });

  test("crea una categoría y aparece en Explorar", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("admin-cat", info.project.name);
    await ensureUser(email, "admin");
    await signIn(context, email, BASE);
    const slug = `e2e-${info.project.name}-${Date.now() % 100000}`;
    const name = `Prueba ${info.project.name} ${Date.now() % 100000}`;

    await page.goto("/es/admin/categorias");
    const form = page.locator("section", { hasText: "Nueva categoría" });
    await form.getByLabel("Nombre (español)").fill(name);
    await form.getByLabel("Nombre (inglés)").fill(`${name} EN`);
    await form.getByLabel("Identificador en la URL").fill(slug);
    await form.getByRole("button", { name: "Crear" }).click();
    await expect(page).toHaveURL(/creada=1/);

    await page.goto("/es/explore");
    await expect(page.getByText(name).first()).toBeAttached();

    // Se deja la base de datos como estaba.
    await admin().from("categories").delete().eq("slug", slug);
  });
});
