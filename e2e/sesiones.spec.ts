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

test.describe("paquete V2.0 (PKG-01, PKG-02)", () => {
  test("el creador sube la plantilla y Arca guarda el ZIP final con su manifiesto", async ({
    page,
    context,
    request,
  }, info) => {
    const email = uniqueEmail("creador-zip", info.project.name);
    const creator = await ensureUser(email, "creator");
    const { data: artifact, error } = await admin()
      .from("artifacts")
      .insert({
        creator_id: creator,
        slug: `paquete-${info.project.name}-${Date.now()}`,
        title: `Paquete ${info.project.name}`,
        tagline: "Para la prueba del paquete",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    await signIn(context, email, BASE);

    const template = await request.get(`${BASE}/plantilla-paquete.zip`);
    await page.goto(`/es/dashboard/artefactos/${artifact.id}?paso=archivos`);
    // El campo solo responde cuando React ha hidratado la página.
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Sube el paquete").setInputFiles({
      name: "mi-herramienta.zip",
      mimeType: "application/zip",
      buffer: await template.body(),
    });
    await expect(page.getByText("mi-herramienta.zip subido.")).toBeVisible({
      timeout: 20_000,
    });

    const { data: version } = await admin()
      .from("artifact_versions")
      .select("version, file_path, file_size, sha256, manifest_json")
      .eq("artifact_id", artifact.id)
      .single();
    const manifest = version?.manifest_json as {
      productId: string;
      version: string;
      files: { path: string; sha256: string }[];
    } | null;
    expect(manifest?.productId).toBe(artifact.id);
    expect(manifest?.version).toBe(version?.version);
    expect(manifest?.files.map((f) => f.path)).toContain("artifact.html");

    // Lo guardado es el ZIP final (con manifest.json), no el subido.
    const { data: file } = await admin()
      .storage.from("artifact-files")
      .download(version!.file_path);
    const bytes = new Uint8Array(await file!.arrayBuffer());
    expect(bytes.byteLength).toBe(version?.file_size);
    const { createHash } = await import("node:crypto");
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(
      version?.sha256,
    );
    expect(Buffer.from(bytes).includes("manifest.json")).toBe(true);
  });

  test("un .html suelto ya no se acepta como paquete", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("creador-html", info.project.name);
    const creator = await ensureUser(email, "creator");
    const { data: artifact, error } = await admin()
      .from("artifacts")
      .insert({
        creator_id: creator,
        slug: `html-${info.project.name}-${Date.now()}`,
        title: `HTML ${info.project.name}`,
        tagline: "Para la prueba del paquete",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    await signIn(context, email, BASE);
    await page.goto(`/es/dashboard/artefactos/${artifact.id}?paso=archivos`);
    // El campo solo responde cuando React ha hidratado la página.
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Sube el paquete").setInputFiles({
      name: "suelto.html",
      mimeType: "text/html",
      buffer: Buffer.from("<!doctype html><p>hola</p>"),
    });
    await expect(
      page.getByText(/^Sube un .zip con la estructura de la plantilla/),
    ).toBeVisible();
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
