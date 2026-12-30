import { expect, test } from "@playwright/test";
import {
  admin,
  ensureUser,
  sessionsEnabled,
  signIn,
  uniqueEmail,
} from "./support/supabase";
import { totp } from "./support/totp";

/*
 * Flujos con sesión real (checklist de producción, punto 1). Necesitan un
 * Supabase de pruebas: en CI lo levanta el trabajo `e2e-sesiones`; en local,
 * `supabase start`, los permisos de prueba (`e2e/support/permisos.sql`) y las
 * variables E2E_SUPABASE_* (ver docs/operaciones.md).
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
  test("el favorito cambia al pulsarlo, se guarda y se puede quitar", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("favorito", info.project.name);
    await ensureUser(email);
    await signIn(context, email, BASE);

    await page.goto("/es/a/planificador-semanal");
    await page.getByRole("button", { name: "Favorito", exact: true }).click();
    const saved = page.getByRole("button", { name: "En favoritos" });
    await expect(saved).toHaveAttribute("aria-pressed", "true");
    await expect(saved).not.toHaveAttribute("aria-busy", "true");

    await page.reload();
    await saved.click();
    const removed = page.getByRole("button", { name: "Favorito", exact: true });
    await expect(removed).toHaveAttribute("aria-pressed", "false");
    await expect(removed).not.toHaveAttribute("aria-busy", "true");
    await page.reload();
    await expect(removed).toBeVisible();
  });

  test("consigue un artefacto gratis y lo ve en su biblioteca", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("comprador", info.project.name);
    const userId = await ensureUser(email);
    await signIn(context, email, BASE);

    await page.goto("/es/a/planificador-semanal");
    await page
      .getByRole("button", { name: "Conseguir gratis" })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/conseguido=1/);

    // El seed no trae paquete: se le da una versión publicada con su prompt.
    const db = admin();
    const { data: art } = await db
      .from("artifacts")
      .select("id")
      .eq("slug", "planificador-semanal")
      .single();
    await db.from("artifact_versions").upsert(
      {
        artifact_id: art!.id,
        version: "1.0.0",
        file_path: `${art!.id}/e2e-1.0.0.zip`,
        file_size: 1024,
        sha256: "e".repeat(64),
        review_status: "approved",
        is_current: true,
        prompt_md: "Reconstruye este planificador a partir de artifact.html.",
      },
      { onConflict: "artifact_id,version", ignoreDuplicates: true },
    );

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

    // Guía de instalación (LIB-03, POR-03): pasos y huella, sin pedir credenciales.
    await page.getByRole("link", { name: "Guía de instalación" }).click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Cómo instalar «Planificador semanal»",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("Glivik nunca te pedirá tu contraseña"),
    ).toBeVisible();
    await expect(page.getByText(/^Cuando hayas descargado/)).toBeVisible();
    await expect(
      page.getByLabel("Prompt").getByText(/^Reconstruye este planificador/),
    ).toBeVisible();
    await expect(page.getByText("e".repeat(64))).toBeAttached();

    // Descargar no cuenta como instalar (LIB-06): se registra la descarga y
    // el comprador declara el resultado.
    const { data: version } = await db
      .from("artifact_versions")
      .select("id")
      .eq("artifact_id", art!.id)
      .eq("version", "1.0.0")
      .single();
    await db
      .from("downloads")
      .insert({ user_id: userId, artifact_version_id: version!.id });
    await page.reload();
    const installed = page.getByRole("button", {
      name: "Instalado correctamente",
    });
    await installed.click();
    await expect(installed).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/^Gracias\. Si algo cambia/)).toBeVisible();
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

test.describe("cuenta (IAM-02, IAM-06)", () => {
  test("edita sus datos, exporta lo suyo y cierra la cuenta", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("cuenta", info.project.name);
    await ensureUser(email);
    await signIn(context, email, BASE);

    await page.goto("/es/account/settings");
    await expect(
      page.getByRole("heading", { level: 1, name: "Ajustes de la cuenta" }),
    ).toBeVisible();
    await page.getByLabel("Nombre visible").fill("Persona de prueba");
    await page.getByLabel("País (dos letras)").fill("es");
    await page
      .getByRole("region", { name: "Tus datos", exact: true })
      .getByRole("button", { name: "Guardar" })
      .click();
    await expect(page.getByText("Guardado.").first()).toBeVisible();

    await page.getByLabel(/^Novedades de Glivik/).check();
    await page
      .getByRole("region", { name: "Correos que recibes" })
      .getByRole("button", { name: "Guardar" })
      .click();
    await expect(
      page
        .getByRole("region", { name: "Correos que recibes" })
        .getByText("Guardado."),
    ).toBeVisible();

    // La exportación es un JSON con sus datos y nada de terceros.
    const res = await page.request.get("/es/account/settings/export");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-disposition"]).toContain("attachment");
    const data = await res.json();
    expect(data.account.email).toBe(email);
    expect(data.account.display_name).toBe("Persona de prueba");
    expect(data.account.country).toBe("ES");
    expect(data.email_preferences.marketing).toBe(true);
    expect(data.email_preferences.marketing_consent_at).toBeTruthy();

    // Cierre: sin la palabra no se cierra; con ella, se pierde el acceso.
    const close = page.getByRole("region", { name: "Cerrar la cuenta" });
    await close.getByLabel("Escribe CERRAR para confirmar").fill("cerrar no");
    await close.getByRole("button", { name: "Cerrar mi cuenta" }).click();
    await expect(
      close.getByText("Escribe CERRAR para confirmar."),
    ).toBeVisible();
    await close.getByLabel("Escribe CERRAR para confirmar").fill("CERRAR");
    await close.getByRole("button", { name: "Cerrar mi cuenta" }).click();
    await expect(page).toHaveURL(/cuenta=cerrada/);
    await page.goto("/es/account/settings");
    await expect(page).toHaveURL(/\/login/);
  });

  test("el admin suspende con motivo y la persona lo ve (IAM-06)", async ({
    page,
    context,
    browser,
  }, info) => {
    const adminEmail = uniqueEmail("admin-susp", info.project.name);
    const creatorEmail = uniqueEmail("susp", info.project.name);
    await ensureUser(adminEmail, "admin");
    const creatorId = await ensureUser(creatorEmail, "creator");
    const { data: profile } = await admin()
      .from("profiles")
      .select("username")
      .eq("id", creatorId)
      .single();
    await signIn(context, adminEmail, BASE);

    await page.goto(`/es/admin/usuarios?q=${profile!.username}`);
    await page.getByText("Suspender", { exact: true }).click();
    await page
      .getByLabel("Motivo de la suspensión (lo verá la persona)")
      .fill("Reseñas falsas en investigación.");
    await page.getByRole("button", { name: "Suspender la cuenta" }).click();
    await expect(page.getByText("Cuenta suspendida.")).toBeVisible();

    const other = await browser.newContext();
    await signIn(other, creatorEmail, BASE);
    const creatorPage = await other.newPage();
    await creatorPage.goto("/es/account/settings");
    await expect(
      creatorPage.getByText("Tu cuenta está suspendida"),
    ).toBeVisible();
    await expect(
      creatorPage.getByText("Motivo: Reseñas falsas en investigación."),
    ).toBeVisible();
    await other.close();
  });
});

test.describe("lista de espera (C27)", () => {
  test("tras apuntarse aparece la encuesta y se guarda sin el correo", async ({
    page,
  }, testInfo) => {
    const email = uniqueEmail("espera", testInfo.project.name);
    const comment = `Un panel de facturas ${Date.now()}`;
    await page.goto("/es/waitlist");
    // La página pinta primero un formulario provisional (Suspense) y luego lo
    // cambia por el definitivo: se espera a que quede uno solo.
    await expect(page.getByLabel("Vender")).toHaveCount(1);
    await page.getByLabel("Tu email").fill(email);
    await page.getByLabel("Vender").check();
    await page.getByRole("button", { name: "Avisadme" }).click();
    await expect(page.getByText("¡Apuntado!")).toBeVisible();

    const survey = page.getByRole("form", {
      name: "Una pregunta rápida (opcional)",
    });
    await survey.getByLabel("Negocios").check();
    await survey.getByLabel("Utilidades").check();
    await survey.getByLabel("De 5 a 15 €").check();
    await survey.getByLabel(/Qué herramienta te gustaría/).fill(comment);
    await survey.getByRole("button", { name: "Enviar respuestas" }).click();
    await expect(page.getByText(/Gracias! Tus respuestas/)).toBeVisible();

    const { data } = await admin()
      .from("waitlist_survey")
      .select("*")
      .eq("comment", comment)
      .single();
    expect(data).toMatchObject({
      role_interest: "creator",
      categories: ["negocios", "utilidades"],
      price_band: "5_15",
      source: "waitlist",
    });
    expect(JSON.stringify(data)).not.toContain(email);
  });
});

test.describe("soporte (SUP-02, SUP-03, VEN-06)", () => {
  test("sin cuenta, la ayuda da un número de caso", async ({ page }) => {
    await page.goto("/es/help");
    await page.getByLabel("Tu correo").fill("visitante-e2e@example.com");
    await page.getByLabel("Tema", { exact: true }).selectOption("other");
    await page.getByLabel("Asunto").fill("Quiero vender en Glivik");
    await page
      .getByLabel("Qué pasa")
      .fill("¿Qué necesito para publicar mi primer artefacto?");
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(page.getByText(/Hemos recibido tu caso #\d+/)).toBeVisible();
  });

  test("el comprador abre un caso, soporte responde y lo comparte con el creador", async ({
    page,
    context,
    browser,
  }, info) => {
    const buyerEmail = uniqueEmail("caso", info.project.name);
    const adminEmail = uniqueEmail("admin-caso", info.project.name);
    const creatorEmail = uniqueEmail("creador-caso", info.project.name);
    const buyerId = await ensureUser(buyerEmail);
    await ensureUser(adminEmail, "admin");
    const creatorId = await ensureUser(creatorEmail, "creator");
    const db = admin();
    const slug = `soporte-${info.project.name}-${Date.now()}`.toLowerCase();
    const subject = `No se descarga ${slug}`;
    const { data: artifact, error } = await db
      .from("artifacts")
      .insert({
        creator_id: creatorId,
        slug,
        title: "Artefacto con soporte",
        status: "approved",
        price_cents: 0,
      })
      .select("id")
      .single();
    expect(error).toBeNull();
    await db
      .from("entitlements")
      .insert({ buyer_id: buyerId, artifact_id: artifact!.id });

    await signIn(context, buyerEmail, BASE);
    await page.goto(
      `/es/account/tickets/nuevo?tema=download&artifact=${artifact!.id}`,
    );
    await expect(page.getByLabel("Tema", { exact: true })).toHaveValue(
      "download",
    );
    await page.getByLabel("Asunto").fill(subject);
    await page
      .getByLabel("Qué pasa")
      .fill("Al pulsar descargar aparece un error.");
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(page.getByText("Hemos recibido tu caso.")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Artefacto con soporte" }),
    ).toBeVisible();
    const ticketUrl = new URL(page.url()).pathname;

    const support = await browser.newContext();
    await signIn(support, adminEmail, BASE);
    const supportPage = await support.newPage();
    await supportPage.goto("/es/admin/soporte");
    await supportPage.getByRole("link", { name: new RegExp(subject) }).click();
    await expect(supportPage.getByText(buyerEmail)).toBeVisible();
    await supportPage
      .getByLabel("Tu mensaje")
      .fill("Nota: revisar el almacenamiento.");
    await supportPage.getByLabel("Nota interna (solo soporte)").check();
    await supportPage.getByRole("button", { name: "Responder" }).click();
    await expect(
      supportPage.getByText("Interna", { exact: true }),
    ).toBeVisible();
    await supportPage.getByLabel("Tu mensaje").fill("¿Puedes probar de nuevo?");
    await supportPage.getByRole("button", { name: "Responder" }).click();
    await expect(
      supportPage.getByText("¿Puedes probar de nuevo?"),
    ).toBeVisible();
    await supportPage
      .getByLabel("Compartir con el creador (72 h para responder)")
      .check();
    await supportPage.getByRole("button", { name: "Guardar" }).click();
    await expect(
      supportPage.getByText("Soporte ha pedido ayuda al creador del producto."),
    ).toBeVisible();
    await support.close();

    await page.goto(ticketUrl);
    await expect(page.getByText("¿Puedes probar de nuevo?")).toBeVisible();
    await expect(page.getByText("Esperando tu respuesta")).toBeVisible();
    await expect(page.getByText("revisar el almacenamiento")).toHaveCount(0);

    const creator = await browser.newContext();
    await signIn(creator, creatorEmail, BASE);
    const creatorPage = await creator.newPage();
    await creatorPage.goto("/es/dashboard/soporte");
    await creatorPage.getByRole("link", { name: new RegExp(subject) }).click();
    await expect(creatorPage).toHaveURL(/\/account\/tickets\/[0-9a-f-]{36}$/);
    await expect(creatorPage.getByText(buyerEmail)).toHaveCount(0);
    await expect(
      creatorPage.getByText("revisar el almacenamiento"),
    ).toHaveCount(0);
    await expect(
      creatorPage.getByRole("heading", { level: 1, name: subject }),
    ).toBeVisible();
    await expect(
      creatorPage.locator("p").filter({ hasText: /^Responde antes del/ }),
    ).toBeVisible();
    await creator.close();
  });
});

test.describe("equipo interno (PRO-05, IAM-04)", () => {
  test("el admin concede moderación y la moderadora solo ve su área", async ({
    page,
    context,
    browser,
  }, info) => {
    const adminEmail = uniqueEmail("admin-roles", info.project.name);
    const modEmail = uniqueEmail("moderadora", info.project.name);
    await ensureUser(adminEmail, "admin");
    await ensureUser(modEmail);
    await signIn(context, adminEmail, BASE);

    await page.goto("/es/admin/usuarios");
    await page.getByLabel("Usuario o correo").fill(modEmail);
    await page.getByLabel("Rol", { exact: true }).selectOption("moderator");
    await page.getByRole("button", { name: "Conceder" }).click();
    await expect(page.getByText("Rol concedido.")).toBeVisible();
    await expect(page.getByText(modEmail)).toBeVisible();

    const mod = await browser.newContext();
    await signIn(mod, modEmail, BASE);
    const modPage = await mod.newPage();
    await modPage.goto("/es/admin/usuarios");
    await expect(modPage).toHaveURL(/\/es\/admin$/);
    const nav = modPage.getByRole("navigation", { name: "Administración" });
    await expect(nav.getByRole("link", { name: "Revisión" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Reportes" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Usuarios" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Pedidos" })).toHaveCount(0);
    await mod.close();
  });

  test("activa la verificación en dos pasos con una app de autenticación", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("mfa", info.project.name);
    await ensureUser(email);
    await signIn(context, email, BASE);

    await page.goto("/es/account/settings");
    await page
      .getByRole("link", { name: "Seguridad (verificación en dos pasos)" })
      .click();
    await expect(
      page.getByText("La verificación en dos pasos está desactivada."),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Activar la verificación en dos pasos" })
      .click();
    await expect(
      page.getByRole("img", { name: "Código QR para la app de autenticación" }),
    ).toBeVisible();
    const secret = (await page.getByTestId("totp-secret").textContent())!;
    await page.getByLabel("Código de la app").fill("000000");
    await page.getByRole("button", { name: "Confirmar y activar" }).click();
    await expect(page.getByText(/El código no es correcto/)).toBeVisible();
    await page.getByLabel("Código de la app").fill(totp(secret.trim()));
    await page.getByRole("button", { name: "Confirmar y activar" }).click();
    await expect(
      page.getByText(
        "La verificación en dos pasos está activa en esta sesión.",
      ),
    ).toBeVisible();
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

  test("el alta de creador está en inglés en /en (C9)", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("new-creator-en", info.project.name);
    await ensureUser(email);
    await signIn(context, email, BASE);

    await page.goto("/en/onboarding/creador");
    await expect(
      page.getByRole("heading", { name: "Creator agreement" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "full creator agreement" }),
    ).toHaveAttribute("href", "/en/legal/acuerdo-creador");
    await page
      .getByRole("button", { name: "Activate my creator account" })
      .click();
    // Sin marcar la casilla, el navegador no envía el formulario.
    await expect(page).toHaveURL(/\/en\/onboarding\/creador/);
  });
});

test.describe("paquete V2.0 (PKG-01, PKG-02)", () => {
  test("el creador sube la plantilla y Glivik guarda el ZIP final con su manifiesto", async ({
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

  test("retira una versión defectuosa y vuelve a la anterior (PKG-04, MOD-04)", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("admin-retira", info.project.name);
    await ensureUser(email, "admin");
    const creator = await ensureUser(
      uniqueEmail("creador-retira", info.project.name),
      "creator",
    );
    const { data: artifact, error } = await admin()
      .from("artifacts")
      .insert({
        creator_id: creator,
        slug: `retirada-${info.project.name}-${Date.now()}`,
        title: `Retirada ${info.project.name}`,
        tagline: "Para la prueba de retirada",
        status: "approved",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    const versions = await admin()
      .from("artifact_versions")
      .insert([
        {
          artifact_id: artifact.id,
          version: "1.0.0",
          file_path: `${creator}/${artifact.id}/package/1-v1.zip`,
          file_size: 10,
          sha256: "a".repeat(64),
          review_status: "superseded",
          is_current: false,
        },
        {
          artifact_id: artifact.id,
          version: "1.1.0",
          file_path: `${creator}/${artifact.id}/package/2-v2.zip`,
          file_size: 10,
          sha256: "b".repeat(64),
          review_status: "approved",
          is_current: true,
        },
      ])
      .select("id, version");
    if (versions.error) throw new Error(versions.error.message);
    await signIn(context, email, BASE);

    await page.goto(`/es/admin/revision/${artifact.id}`);
    const form = page.locator("details", {
      hasText: "Moderar la versión 1.1.0",
    });
    await form.getByText("Moderar la versión 1.1.0").click();
    await form.getByLabel("Motivo").fill("Envía datos a un servidor externo.");
    await form.getByRole("button", { name: "Aplicar" }).click();
    await expect(page).toHaveURL(/version=withdrawn/);
    await expect(page.getByText("1.0.0 · Publicada")).toBeVisible();

    const { data } = await admin()
      .from("artifact_versions")
      .select("version, review_status, is_current")
      .eq("artifact_id", artifact.id)
      .order("version");
    expect(data).toEqual([
      { version: "1.0.0", review_status: "approved", is_current: true },
      { version: "1.1.0", review_status: "withdrawn", is_current: false },
    ]);
  });

  test("registra una prueba y la ficha solo marca lo probado (POR-02)", async ({
    page,
    context,
  }, info) => {
    const email = uniqueEmail("admin-compat", info.project.name);
    await ensureUser(email, "admin");
    const creator = await ensureUser(
      uniqueEmail("creador-compat", info.project.name),
      "creator",
    );
    const slug = `compat-${info.project.name}-${Date.now()}`;
    const { data: artifact, error } = await admin()
      .from("artifacts")
      .insert({
        creator_id: creator,
        slug,
        title: `Compat ${info.project.name}`,
        tagline: "Para la prueba de compatibilidad",
        status: "approved",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    const { error: vError } = await admin()
      .from("artifact_versions")
      .insert({
        artifact_id: artifact.id,
        version: "1.0.0",
        file_path: `${creator}/${artifact.id}/package/1-v1.zip`,
        file_size: 10,
        sha256: "c".repeat(64),
        review_status: "approved",
        is_current: true,
      });
    if (vError) throw new Error(vError.message);
    const client = `Cliente ${info.project.name} ${Date.now() % 100000}`;
    await signIn(context, email, BASE);

    try {
      await page.goto("/es/admin/compatibilidad");
      const form = page.locator("div", { hasText: "Nueva combinación" }).last();
      await form.getByLabel("Cliente de Claude").fill(client);
      await form.getByLabel("Plan", { exact: true }).fill("Pro");
      await form.getByRole("button", { name: "Añadir" }).click();
      await expect(page).toHaveURL(/creada=1/);

      await page.goto(`/es/a/${slug}`);
      await expect(
        page.getByText(/Aún no hemos verificado|Sin verificar/).first(),
      ).toBeVisible();
      await expect(page.getByText(`Probado en ${client}`)).toHaveCount(0);

      await page.goto(`/es/admin/revision/${artifact.id}`);
      await page
        .getByLabel("Combinación")
        .selectOption({ label: `${client} · Pro` });
      await page.getByRole("button", { name: "Registrar prueba" }).click();
      await expect(page.getByText("Prueba registrada.")).toBeVisible();

      await page.goto(`/es/a/${slug}`);
      await expect(page.getByText(`Probado en ${client} · Pro`)).toBeVisible();
    } finally {
      // Se deja la base de datos como estaba.
      const { data: target } = await admin()
        .from("compatibility_targets")
        .select("id")
        .eq("client", client)
        .maybeSingle();
      if (target) {
        await admin()
          .from("compatibility_tests")
          .delete()
          .eq("target_id", target.id);
        await admin()
          .from("compatibility_targets")
          .delete()
          .eq("id", target.id);
      }
    }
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

// Portada de 1 × 1 píxel (PNG válido) para no depender de archivos externos.
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("publicar de principio a fin (C1)", () => {
  test("el creador sube y envía un artefacto, el admin lo aprueba y la ficha es pública", async ({
    page,
    context,
    request,
  }, info) => {
    test.slow();
    const creatorEmail = uniqueEmail("creador-c1", info.project.name);
    const adminEmail = uniqueEmail("admin-c1", info.project.name);
    await ensureUser(creatorEmail, "creator");
    await ensureUser(adminEmail, "admin");
    const title = `Subir y aprobar ${info.project.name} ${Date.now() % 100000}`;

    // 1. El creador abre un borrador desde su panel.
    await signIn(context, creatorEmail, BASE);
    await page.goto("/es/dashboard");
    await page.getByRole("button", { name: "Nuevo artefacto" }).first().click();
    await expect(page).toHaveURL(/\/dashboard\/artefactos\/[0-9a-f-]{36}/);
    const id = page.url().match(/artefactos\/([0-9a-f-]{36})/)![1];

    // 2. Sube el paquete (la plantilla oficial) y la portada al almacenamiento.
    const template = await request.get(`${BASE}/plantilla-paquete.zip`);
    await page.goto(`/es/dashboard/artefactos/${id}?paso=archivos`);
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Sube el paquete").setInputFiles({
      name: "c1-herramienta.zip",
      mimeType: "application/zip",
      buffer: await template.body(),
    });
    await expect(page.getByText("c1-herramienta.zip subido.")).toBeVisible({
      timeout: 20_000,
    });
    await page.getByLabel("Sube la portada").setInputFiles({
      name: "c1-portada.png",
      mimeType: "image/png",
      buffer: PNG_1X1,
    });
    await expect(page.getByText("c1-portada.png subido.")).toBeVisible({
      timeout: 20_000,
    });

    // 3. Rellena los detalles.
    await page.goto(`/es/dashboard/artefactos/${id}?paso=detalles`);
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Frase corta").fill("Prueba completa de publicación");
    await page
      .getByLabel("Descripción")
      .fill(
        "Herramienta de prueba: recorre la subida, el envío a revisión y la aprobación.",
      );
    await page.getByLabel("Categoría").selectOption({ index: 1 });
    await page.getByRole("button", { name: "Guardar ahora" }).click();
    await expect(page.getByText(/Guardado a las/)).toBeVisible();

    // 4. Lo envía a revisión.
    await page.goto(`/es/dashboard/artefactos/${id}?paso=enviar`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Enviar a revisión" }).click();
    await expect(page).toHaveURL(/enviado=1/);
    const { data: sent } = await admin()
      .from("artifacts")
      .select("status, slug")
      .eq("id", id)
      .single();
    expect(sent?.status).toBe("pending_review");
    expect(sent?.slug).not.toMatch(/^borrador-/);

    // 5. El admin revisa: registra una prueba de compatibilidad superada
    // (MOD-03, combinaciones de D02), marca las comprobaciones y aprueba.
    await context.clearCookies();
    await signIn(context, adminEmail, BASE);
    await page.goto(`/es/admin/revision/${id}`);
    await page
      .getByLabel("Combinación")
      .selectOption({ label: "Claude.ai web · Pro" });
    await page.getByRole("button", { name: "Registrar prueba" }).click();
    await expect(page.getByText("Prueba registrada.")).toBeVisible();
    await page.reload();
    // Las casillas solo cuentan cuando React ha hidratado la página: se
    // espera y, si hiciera falta, se vuelven a marcar.
    await page.waitForLoadState("networkidle");
    const approve = page.getByRole("button", { name: "Aprobar y publicar" });
    await expect(async () => {
      for (const box of await page
        .getByRole("group", { name: "Comprobaciones a mano" })
        .getByRole("checkbox")
        .all())
        await box.check();
      await expect(approve).toBeEnabled({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
    await approve.click();
    await expect(page).toHaveURL(/revisado=aprobado/);

    const { data: done } = await admin()
      .from("artifacts")
      .select("status, slug")
      .eq("id", id)
      .single();
    expect(done?.status).toBe("approved");
    const { data: version } = await admin()
      .from("artifact_versions")
      .select("review_status, is_current")
      .eq("artifact_id", id)
      .single();
    expect(version?.review_status).toBe("approved");
    expect(version?.is_current).toBe(true);

    // 6. La ficha ya es pública, también sin sesión.
    await context.clearCookies();
    await page.goto(`/es/a/${done!.slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: title }),
    ).toBeVisible();
  });
});
