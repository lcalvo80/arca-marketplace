import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  admin,
  ensureUser,
  sessionsEnabled,
  signIn,
  uniqueEmail,
} from "./support/supabase";
import {
  anonClient,
  DEMOS,
  demoScreenshot,
  demoZip,
  enableCharges,
  eventId,
  publishDemo,
  sha256,
  signedEvent,
  unzipText,
  userClient,
  webhookSecret,
  type DemoSlug,
} from "./support/demos";

/*
 * Catálogo piloto (V13): escenarios E01–E10 del documento de demos
 * (docs/producto/artefactos-demo-v1.md, sección 14), con los cinco paquetes
 * reales de demos/. Necesitan el Supabase de pruebas, como sesiones.spec.ts.
 *
 * E04 y E09 usan además el webhook de Stripe con un secreto de pruebas local
 * (E2E_STRIPE_WEBHOOK_SECRET): los eventos se firman aquí, sin red. E07
 * (reconstruir en Claude con otra cuenta) no se puede automatizar: se hace a
 * mano y se registra en demos/README.md.
 */
test.skip(!sessionsEnabled, "Sin Supabase de pruebas (E2E_SUPABASE_URL)");
// Muchos datos por prueba: basta con el navegador de escritorio.
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "Solo en escritorio");
});

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

/** Palabra única por prueba, para encontrar sus fichas sin pisar otras. */
function tokenFor(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

async function uploadPackage(
  page: Page,
  label: string,
  name: string,
  buffer: Buffer,
) {
  // El campo solo responde cuando React ha hidratado la página.
  await page.waitForLoadState("networkidle");
  await page.getByLabel(label).setInputFiles({
    name,
    mimeType: "application/zip",
    buffer,
  });
}

/** El admin registra la prueba de compatibilidad, marca las comprobaciones y aprueba. */
async function approveAsAdmin(page: Page, id: string, button: string) {
  await page.goto(`/es/admin/revision/${id}`);
  await page
    .getByLabel("Combinación")
    .first()
    .selectOption({ label: "Claude.ai web · Pro" });
  await page.getByRole("button", { name: "Registrar prueba" }).first().click();
  await expect(page.getByText("Prueba registrada.")).toBeVisible();
  await page.reload();
  await page.waitForLoadState("networkidle");
  const approve = page.getByRole("button", { name: button });
  await expect(async () => {
    for (const box of await page
      .getByRole("group", { name: "Comprobaciones a mano" })
      .getByRole("checkbox")
      .all())
      await box.check();
    await expect(approve).toBeEnabled({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await approve.click();
}

/** Pulsa «Enviar a revisión» cuando la página ya responde (tras hidratar). */
async function sendToReview(page: Page) {
  const send = page.getByRole("button", { name: "Enviar a revisión" });
  await expect(send).toBeEnabled({ timeout: 20_000 });
  await expect(async () => {
    if (!/enviado=1/.test(page.url())) await send.click({ timeout: 2_000 });
    await expect(page).toHaveURL(/enviado=1/, { timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
}

/**
 * La captura existe y la sirve el almacenamiento público de medios. En local
 * next/image no optimiza imágenes de 127.0.0.1 (solo *.supabase.co), así que
 * se pide el archivo original.
 */
async function expectServedImage(page: Page, src: string | null) {
  expect(src).toBeTruthy();
  const original = src!.startsWith("/_next/image")
    ? new URL(src!, BASE).searchParams.get("url")!
    : src!;
  expect(original).toContain("/storage/v1/object/public/artifact-media/");
  const res = await page.request.get(original);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
}

/** Descarga desde la biblioteca con el botón real y devuelve los bytes. */
async function downloadFromLibrary(page: Page, title: string) {
  await page.goto("/es/library");
  const card = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: title }) });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    card.getByRole("button", { name: "Descargar" }).click(),
  ]);
  const path = await download.path();
  return {
    bytes: new Uint8Array(await readFile(path!)),
    url: download.url(),
    name: download.suggestedFilename(),
  };
}

test.describe("catálogo piloto V13 (E01–E10)", () => {
  test("E01 · el creador sube D01 con precio y licencia y lo envía a revisión; sin acuerdo o sin paquete no se publica", async ({
    page,
    context,
    browser,
  }, info) => {
    test.slow();
    const creatorEmail = uniqueEmail("e01-creador", info.project.name);
    await ensureUser(creatorEmail, "creator");
    const token = tokenFor("e01");
    const title = `${DEMOS["project-control-studio"].title} ${token}`;

    // Sin acuerdo de creador no hay panel: se le manda al alta.
    const outsiderEmail = uniqueEmail("e01-sin-acuerdo", info.project.name);
    await ensureUser(outsiderEmail);
    const outsider = await browser.newContext();
    await signIn(outsider, outsiderEmail, BASE);
    const outsiderPage = await outsider.newPage();
    await outsiderPage.goto("/es/dashboard");
    await expect(outsiderPage).not.toHaveURL(/\/es\/dashboard$/);
    await outsider.close();

    await signIn(context, creatorEmail, BASE);
    await page.goto("/es/dashboard");
    await page.getByRole("button", { name: "Nuevo artefacto" }).first().click();
    await expect(page).toHaveURL(/\/dashboard\/artefactos\/[0-9a-f-]{36}/);
    const id = page.url().match(/artefactos\/([0-9a-f-]{36})/)![1];

    // Sin paquete, enviar a revisión no lo deja pasar.
    await page.goto(`/es/dashboard/artefactos/${id}?paso=enviar`);
    const send = page.getByRole("button", { name: "Enviar a revisión" });
    await expect(send).toBeVisible();
    if (await send.isEnabled()) {
      await send.click();
      await page.waitForTimeout(1_500);
      await expect(page).not.toHaveURL(/enviado=1/);
    }
    const { data: draft } = await admin()
      .from("artifacts")
      .select("status")
      .eq("id", id)
      .single();
    expect(draft?.status).toBe("draft");

    // Paquete real de D01 y captura real.
    await page.goto(`/es/dashboard/artefactos/${id}?paso=archivos`);
    await uploadPackage(
      page,
      "Sube el paquete",
      "project-control-studio-1.0.0.zip",
      demoZip("project-control-studio"),
    );
    await expect(
      page.getByText("project-control-studio-1.0.0.zip subido."),
    ).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("Sube la portada").setInputFiles({
      name: "d01-1440.png",
      mimeType: "image/png",
      buffer: await demoScreenshot(browser, "project-control-studio"),
    });
    await expect(page.getByText("d01-1440.png subido.")).toBeVisible({
      timeout: 20_000,
    });

    // Metadatos.
    await page.goto(`/es/dashboard/artefactos/${id}?paso=detalles`);
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Título").fill(title);
    await page
      .getByLabel("Frase corta")
      .fill("Proyectos, riesgos y KPI en un solo archivo, sin conexión.");
    await page
      .getByLabel("Descripción")
      .fill(
        "Controla proyectos, presupuesto y riesgos. Funciona sin conexión y exporta e importa JSON.",
      );
    await page.getByLabel("Categoría").selectOption({ label: "Productividad" });
    await page.getByRole("button", { name: "Guardar ahora" }).click();
    await expect(page.getByText(/Guardado a las/)).toBeVisible();

    // Precio de referencia (29 €) y licencia personal.
    await page.goto(`/es/dashboard/artefactos/${id}?paso=precio`);
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Precio").fill("29");
    await page.getByLabel(/^Uso personal/).check();
    await page
      .getByRole("button", { name: /Guardar precio y licencia|Guardar ahora/ })
      .first()
      .click();
    await expect(async () => {
      const { data } = await admin()
        .from("artifacts")
        .select("price_cents, license_type")
        .eq("id", id)
        .single();
      expect(data).toEqual({ price_cents: 2900, license_type: "personal" });
    }).toPass({ timeout: 10_000 });

    // Enviar a revisión: queda pendiente, no publicado.
    await page.goto(`/es/dashboard/artefactos/${id}?paso=enviar`);
    await sendToReview(page);
    const { data: sent } = await admin()
      .from("artifacts")
      .select("status, slug")
      .eq("id", id)
      .single();
    expect(sent?.status).toBe("pending_review");
    const { data: version } = await admin()
      .from("artifact_versions")
      .select("version, review_status, manifest_json")
      .eq("artifact_id", id)
      .single();
    expect(version?.version).toBe("1.0.0");
    expect(version?.review_status).toBe("pending");
    expect((version?.manifest_json as { licenseId: string }).licenseId).toBe(
      "glivik-personal-v1",
    );

    // Mientras se revisa, nadie lo ve en el catálogo.
    await context.clearCookies();
    // (Con la carga por partes de Next, la página de «no encontrado» puede
    // responder 200: se comprueba lo que se ve.)
    await page.goto(`/es/a/${sent!.slug}`);
    await expect(page.getByText("Aquí no hay nada")).toBeVisible();
    await expect(page.getByRole("heading", { name: title })).toHaveCount(0);
  });

  test("E02 · moderación: el paquete válido queda revisable con su huella y los inválidos se rechazan", async ({
    page,
    context,
  }, info) => {
    test.slow();
    const email = uniqueEmail("e02-creador", info.project.name);
    const creatorId = await ensureUser(email, "creator");
    const { data: artifact, error } = await admin()
      .from("artifacts")
      .insert({
        creator_id: creatorId,
        slug: `e02-${tokenFor("")}`,
        title: `Automation ROI Lab ${tokenFor("e02")}`,
        tagline: "Moderación del catálogo piloto",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    await signIn(context, email, BASE);
    await page.goto(`/es/dashboard/artefactos/${artifact.id}?paso=archivos`);

    // 1. Falta un archivo obligatorio (TESTS.md).
    const withoutTests = demoZip("automation-roi-lab", (files) =>
      files.filter((f) => f.name !== "TESTS.md"),
    );
    await uploadPackage(page, "Sube el paquete", "sin-tests.zip", withoutTests);
    await expect(page.getByText("El paquete no se puede aceptar.")).toBeVisible(
      { timeout: 20_000 },
    );
    await expect(
      page.getByText("Falta TESTS.md en la raíz del paquete."),
    ).toBeVisible();

    // 2. Una ruta que se sale de la carpeta (../).
    await page.reload();
    const outside = demoZip("automation-roi-lab", (files) => [
      ...files,
      { name: "../fuera.txt", data: new TextEncoder().encode("fuera") },
    ]);
    await uploadPackage(page, "Sube el paquete", "ruta-fuera.zip", outside);
    await expect(
      page.getByText("Contiene una ruta que se sale de la carpeta."),
    ).toBeVisible({ timeout: 20_000 });

    // Ninguno de los dos llega a la base de datos ni al almacenamiento.
    const { data: none } = await admin()
      .from("artifact_versions")
      .select("id")
      .eq("artifact_id", artifact.id);
    expect(none).toEqual([]);
    const { data: stored } = await admin()
      .storage.from("artifact-files")
      .list(`${creatorId}/${artifact.id}/package`);
    expect(stored ?? []).toEqual([]);

    // Pero los dos rechazos quedan registrados con su huella y su motivo (C38).
    const { data: rejected, error: rejectedError } = await admin()
      .from("package_rejections")
      .select("file_name, file_size, sha256, stage, findings")
      .eq("artifact_id", artifact.id)
      .order("id");
    if (rejectedError) throw new Error(rejectedError.message);
    expect(rejected).toHaveLength(2);
    expect(rejected![0]).toMatchObject({
      file_name: "sin-tests.zip",
      file_size: withoutTests.byteLength,
      sha256: sha256(withoutTests),
      stage: "montaje",
    });
    expect(JSON.stringify(rejected![0].findings)).toContain("pkg-missing");
    expect(rejected![1]).toMatchObject({
      file_name: "ruta-fuera.zip",
      sha256: sha256(outside),
      stage: "validacion",
    });
    expect(JSON.stringify(rejected![1].findings)).toContain("zip-slip");

    // 3. El paquete real de D02: queda en revisión con su huella.
    await page.reload();
    await uploadPackage(
      page,
      "Sube el paquete",
      "automation-roi-lab-1.0.0.zip",
      demoZip("automation-roi-lab"),
    );
    await expect(
      page.getByText("automation-roi-lab-1.0.0.zip subido."),
    ).toBeVisible({ timeout: 20_000 });
    const { data: version } = await admin()
      .from("artifact_versions")
      .select("version, review_status, file_path, file_size, sha256")
      .eq("artifact_id", artifact.id)
      .single();
    expect(version?.review_status).toBe("pending");
    expect(version?.sha256).toMatch(/^[0-9a-f]{64}$/);
    const { data: file } = await admin()
      .storage.from("artifact-files")
      .download(version!.file_path);
    const bytes = new Uint8Array(await file!.arrayBuffer());
    expect(bytes.byteLength).toBe(version?.file_size);
    expect(sha256(bytes)).toBe(version?.sha256);
  });

  test("E03 · catálogo: cinco fichas aprobadas, búsqueda por nombre, filtros de categoría y gratis, y ficha completa", async ({
    page,
    browser,
  }, info) => {
    test.slow();
    const creatorId = await ensureUser(
      uniqueEmail("e03-creador", info.project.name),
      "creator",
    );
    const token = tokenFor("e03");
    const published: Record<string, { slug: string; title: string }> = {};
    for (const slug of Object.keys(DEMOS) as DemoSlug[]) {
      published[slug] = await publishDemo({
        browser,
        creatorId,
        slug,
        token,
      });
    }

    const results = page.locator("main a[href*='/a/']");
    const titlesIn = async () =>
      (await results.allTextContents()).filter((t) => t.includes(token));

    // Búsqueda por nombre: el token está en los cinco títulos.
    await page.goto(`/es/explore?q=${token}`);
    await expect(async () => {
      const found = await titlesIn();
      for (const slug of Object.keys(DEMOS) as DemoSlug[])
        expect(found.join(" ")).toContain(published[slug].title);
    }).toPass({ timeout: 15_000 });

    await page.goto(
      `/es/explore?q=${encodeURIComponent(`Quiz Studio ${token}`)}`,
    );
    await expect(
      page.getByRole("link", { name: new RegExp(`Quiz Studio ${token}`) }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", {
        name: new RegExp(`Trip Planner Studio ${token}`),
      }),
    ).toHaveCount(0);

    // Filtro de precio «Gratis»: solo D05.
    await page.goto(`/es/explore?q=${token}&price=free`);
    await expect(async () => {
      const found = (await titlesIn()).join(" ");
      expect(found).toContain(published["quiz-studio"].title);
      expect(found).not.toContain(published["project-control-studio"].title);
    }).toPass({ timeout: 15_000 });

    // Filtro de categoría «Automatización»: solo D02.
    await page.goto(`/es/explore?q=${token}&category=automatizacion`);
    await expect(async () => {
      const found = (await titlesIn()).join(" ");
      expect(found).toContain(published["automation-roi-lab"].title);
      expect(found).not.toContain(published["quiz-studio"].title);
    }).toPass({ timeout: 15_000 });

    // Ficha: versión, requisitos (límites), capturas, descripción, precio y
    // compatibilidad real (nada verificado aún, porque C02 está pendiente).
    for (const slug of Object.keys(DEMOS) as DemoSlug[]) {
      await page.goto(`/es/a/${published[slug].slug}`);
      await expect(
        page.getByRole("heading", { level: 1, name: published[slug].title }),
      ).toBeVisible();
      const facts = page.locator("section, div", {
        has: page.getByRole("heading", { name: "Ficha del producto" }),
      });
      await expect(facts.getByText(/^1\.0\.0 ·/).first()).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Requisitos" }),
      ).toBeVisible();
      const shot = page
        .getByRole("img", { name: `Captura de ${published[slug].title}` })
        .first();
      await expect(shot).toBeVisible();
      await expectServedImage(page, await shot.getAttribute("src"));
      await expect(
        page.getByText(`Producto ${DEMOS[slug].id} del catálogo piloto`),
      ).toBeVisible();
      if (DEMOS[slug].priceCents === 0) {
        await expect(page.getByText("Gratis").first()).toBeVisible();
      } else {
        const euros = DEMOS[slug].priceCents / 100;
        await expect(
          page.getByText(new RegExp(`^${euros}\\s€$`)).first(),
        ).toBeVisible();
      }
      await expect(
        page.getByText(
          "Aún no hemos verificado en qué clientes y planes de Claude funciona esta versión.",
        ),
      ).toBeVisible();
    }
  });

  test("E05 · D05 gratis: una sola licencia y biblioteca, sin pedido ni cobro", async ({
    page,
    context,
    browser,
  }, info) => {
    const creatorId = await ensureUser(
      uniqueEmail("e05-creador", info.project.name),
      "creator",
    );
    const buyerEmail = uniqueEmail("e05-comprador", info.project.name);
    const buyerId = await ensureUser(buyerEmail);
    const d05 = await publishDemo({
      browser,
      creatorId,
      slug: "quiz-studio",
      token: tokenFor("e05"),
    });

    await signIn(context, buyerEmail, BASE);
    await page.goto(`/es/a/${d05.slug}`);
    await page
      .getByRole("button", { name: "Conseguir gratis" })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/conseguido=1/);
    // Segunda vez: ya es suyo, no se duplica.
    await page.goto(`/es/a/${d05.slug}`);
    await expect(page.getByText("Ya es tuyo").first()).toBeVisible();

    const db = admin();
    const { data: rights } = await db
      .from("entitlements")
      .select("order_id")
      .eq("buyer_id", buyerId)
      .eq("artifact_id", d05.id);
    expect(rights).toHaveLength(1);
    const { count: orders } = await db
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("artifact_id", d05.id);
    expect(orders ?? 0).toBe(0);
    const { count: ledger } = await db
      .from("ledger_entries")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", creatorId);
    expect(ledger ?? 0).toBe(0);

    // Biblioteca y licencia en PDF.
    await page.goto("/es/library");
    await expect(page.getByRole("heading", { name: d05.title })).toHaveCount(1);
    const { bytes } = await downloadFromLibrary(page, d05.title);
    expect(sha256(bytes)).toBe(d05.sha256);
  });

  test("E06 · descarga segura: ajeno no descarga, la URL caduca y el comprador recibe el ZIP con su huella", async ({
    page,
    context,
    browser,
  }, info) => {
    const creatorId = await ensureUser(
      uniqueEmail("e06-creador", info.project.name),
      "creator",
    );
    const buyerEmail = uniqueEmail("e06-comprador", info.project.name);
    const buyerId = await ensureUser(buyerEmail);
    const strangerEmail = uniqueEmail("e06-ajeno", info.project.name);
    await ensureUser(strangerEmail);
    const d04 = await publishDemo({
      browser,
      creatorId,
      slug: "trip-planner-studio",
      token: tokenFor("e06"),
    });
    await admin()
      .from("entitlements")
      .insert({ buyer_id: buyerId, artifact_id: d04.id });
    const { data: version } = await admin()
      .from("artifact_versions")
      .select("file_path")
      .eq("artifact_id", d04.id)
      .single();

    // Persona ajena: ni la base de datos ni el almacenamiento le dan el paquete.
    const stranger = await userClient(strangerEmail);
    const denied = await stranger.rpc("request_download", { target: d04.id });
    expect(denied.error?.code).toBe("42501");
    const direct = await stranger.storage
      .from("artifact-files")
      .download(version!.file_path);
    expect(direct.data).toBeNull();
    const signedByStranger = await stranger.storage
      .from("artifact-files")
      .createSignedUrl(version!.file_path, 60);
    expect(signedByStranger.data?.signedUrl ?? null).toBeNull();
    const anon = await anonClient();
    const anonDirect = await anon.storage
      .from("artifact-files")
      .download(version!.file_path);
    expect(anonDirect.data).toBeNull();

    // Comprador: la web firma una URL de 5 minutos y el ZIP coincide con la huella.
    await signIn(context, buyerEmail, BASE);
    const { bytes, url, name } = await downloadFromLibrary(page, d04.title);
    expect(sha256(bytes)).toBe(d04.sha256);
    expect(name).toMatch(/1\.0\.0.*\.zip$/);
    const signedToken = new URL(url).searchParams.get("token")!;
    const claims = JSON.parse(
      Buffer.from(signedToken.split(".")[1], "base64url").toString(),
    ) as { exp: number; iat: number };
    expect(claims.exp - claims.iat).toBe(300);

    // Una URL caducada la rechaza el almacenamiento.
    const { data: short } = await admin()
      .storage.from("artifact-files")
      .createSignedUrl(version!.file_path, 1);
    await page.waitForTimeout(2_500);
    const expired = await page.request.get(short!.signedUrl);
    expect(expired.ok()).toBe(false);
  });

  test("E08 · D02 1.0.1: arreglo visual revisado, huella nueva y la 1.0.0 se conserva", async ({
    page,
    context,
    browser,
  }, info) => {
    test.slow();
    const creatorEmail = uniqueEmail("e08-creador", info.project.name);
    const creatorId = await ensureUser(creatorEmail, "creator");
    const adminEmail = uniqueEmail("e08-admin", info.project.name);
    await ensureUser(adminEmail, "admin");
    const buyerEmail = uniqueEmail("e08-comprador", info.project.name);
    const buyerId = await ensureUser(buyerEmail);
    const d02 = await publishDemo({
      browser,
      creatorId,
      slug: "automation-roi-lab",
      token: tokenFor("e08"),
    });
    await admin()
      .from("entitlements")
      .insert({ buyer_id: buyerId, artifact_id: d02.id });

    // El comprador ya tiene la 1.0.0.
    const buyer = await browser.newContext();
    await signIn(buyer, buyerEmail, BASE);
    const buyerPage = await buyer.newPage();
    const first = await downloadFromLibrary(buyerPage, d02.title);
    expect(sha256(first.bytes)).toBe(d02.sha256);

    // 1.0.1: solo cambia el estilo (más espacio en las celdas); las fórmulas no.
    const fixed = demoZip("automation-roi-lab", (files) =>
      files.map((f) => {
        if (f.name === "artifact.html") {
          const html = new TextDecoder().decode(f.data);
          const patched = html.replace(
            "</style>",
            "      /* 1.0.1: más aire en las celdas de las tablas */\n      td, th { padding-block: 0.55rem; }\n    </style>",
          );
          if (patched === html) throw new Error("No se aplicó el arreglo");
          return { ...f, data: new TextEncoder().encode(patched) };
        }
        if (f.name === "CHANGELOG.md") {
          const text = new TextDecoder().decode(f.data);
          return {
            ...f,
            data: new TextEncoder().encode(
              text.replace(
                /\n## /,
                "\n## 1.0.1\n\n- Corrección visual: más espacio en las celdas de las tablas. Sin cambios en las fórmulas.\n\n## ",
              ),
            ),
          };
        }
        return f;
      }),
    );

    await signIn(context, creatorEmail, BASE);
    await page.goto(`/es/dashboard/artefactos/${d02.id}/version`);
    await page.waitForLoadState("networkidle");
    await page.locator("#version").fill("1.0.1");
    await page
      .locator("#changelog")
      .fill("Corrección visual de las tablas. Las fórmulas no cambian.");
    await uploadPackage(
      page,
      "Sube el paquete de la versión nueva",
      "automation-roi-lab-1.0.1.zip",
      fixed,
    );
    // Al terminar el análisis, la web lleva al panel con la confirmación.
    await expect(
      page.getByText(/^Versión nueva enviada a revisión/),
    ).toBeVisible({ timeout: 20_000 });

    // Mientras se revisa, el comprador sigue con la 1.0.0.
    const { data: pending } = await admin()
      .from("artifact_versions")
      .select("version, review_status, is_current, sha256")
      .eq("artifact_id", d02.id)
      .order("version");
    expect(pending?.map((v) => [v.version, v.review_status])).toEqual([
      ["1.0.0", "approved"],
      ["1.0.1", "pending"],
    ]);
    const newHash = pending![1].sha256;
    expect(newHash).not.toBe(d02.sha256);

    // Revisión del admin.
    await context.clearCookies();
    await signIn(context, adminEmail, BASE);
    await approveAsAdmin(page, d02.id, "Aprobar versión");
    await expect(async () => {
      const { data } = await admin()
        .from("artifact_versions")
        .select("version, review_status, is_current, sha256, file_path")
        .eq("artifact_id", d02.id)
        .order("version");
      expect(
        data?.map((v) => [v.version, v.review_status, v.is_current]),
      ).toEqual([
        ["1.0.0", "superseded", false],
        ["1.0.1", "approved", true],
      ]);
      // La 1.0.0 no se sobrescribe: sigue en el almacenamiento con su huella.
      const { data: old } = await admin()
        .storage.from("artifact-files")
        .download(data![0].file_path);
      expect(sha256(new Uint8Array(await old!.arrayBuffer()))).toBe(d02.sha256);
    }).toPass({ timeout: 15_000 });

    // El comprador ve «Versión nueva» y descarga la 1.0.1 (todas las
    // actualizaciones incluidas, ADR 0009).
    await buyerPage.goto("/es/library");
    await expect(buyerPage.getByText("Versión nueva")).toBeVisible();
    const second = await downloadFromLibrary(buyerPage, d02.title);
    expect(sha256(second.bytes)).toBe(newHash);
    const html = unzipText(second.bytes, "artifact.html");
    expect(html).toContain("1.0.1: más aire en las celdas");

    // Las fórmulas no cambian: la 1.0.1 da los mismos resultados (D02-01).
    const demo = await buyer.newPage();
    await demo.setContent(html);
    await demo.locator('nav.tabs [data-tab="results"]').click();
    const results = demo.locator("#results-body");
    await expect(results).toContainText(/252,00\s%/);
    await expect(results).toContainText(/1\.760,00\s€/);
    await expect(results).toContainText(/3,41 meses/);
    await buyer.close();
    void buyerId;
  });

  test("E10 · demos seguras: la ficha no ejecuta HTML y el paquete de pago no se lee sin licencia", async ({
    page,
    browser,
  }, info) => {
    const creatorId = await ensureUser(
      uniqueEmail("e10-creador", info.project.name),
      "creator",
    );
    const d03 = await publishDemo({
      browser,
      creatorId,
      slug: "csv-insight-studio",
      token: tokenFor("e10"),
    });

    // La ficha solo trae imágenes: ni iframes ni el HTML del paquete.
    const html: string[] = [];
    page.on("response", async (res) => {
      if ((res.headers()["content-type"] ?? "").includes("text/html"))
        html.push(res.url());
    });
    await page.goto(`/es/a/${d03.slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: d03.title }),
    ).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(
      html.filter((u) =>
        /artifact-files|artifact-demos|artifact\.html/.test(u),
      ),
    ).toEqual([]);
    const screenshots = await page
      .getByRole("img", { name: `Captura de ${d03.title}` })
      .evaluateAll((imgs) =>
        imgs.map(
          (i) =>
            (i as HTMLImageElement).currentSrc || (i as HTMLImageElement).src,
        ),
      );
    expect(screenshots.length).toBeGreaterThan(0);

    // Sin licencia, el contenido privado del paquete no se lee.
    const anon = await anonClient();
    const { data: publicVersion } = await anon
      .from("artifact_versions")
      .select("prompt_md, tests_md, file_path, manifest_json")
      .eq("artifact_id", d03.id);
    for (const row of publicVersion ?? []) {
      expect(row.prompt_md ?? null).toBeNull();
      expect(row.file_path ?? null).toBeNull();
    }
    const stolen = await anon.storage
      .from("artifact-files")
      .download(`${creatorId}/${d03.id}/package/1-v1.0.0.zip`);
    expect(stolen.data).toBeNull();
  });
});

test.describe("catálogo piloto V13: pagos simulados (E04, E09)", () => {
  test.skip(
    !webhookSecret,
    "Sin secreto de webhook de pruebas (E2E_STRIPE_WEBHOOK_SECRET)",
  );

  /** Pedido creado como lo hace la web antes de ir a Stripe (ORD-01, ORD-02). */
  async function openOrder(buyerId: string, artifactId: string) {
    const db = admin();
    const { data: quote, error: qError } = await db
      .rpc("create_checkout_quote", { buyer: buyerId, target: artifactId })
      .single<{ quote_id: string }>();
    if (qError) throw new Error(`Cotización: ${qError.message}`);
    const { data: order, error } = await db
      .rpc("create_checkout_order", {
        buyer: buyerId,
        quote: quote.quote_id,
        waiver_accepted: true,
        terms: "e2e",
        refunds: "e2e",
      })
      .single<{ order_id: string; amount_cents: number }>();
    if (error) throw new Error(`Pedido: ${error.message}`);
    return order;
  }

  async function postEvent(page: Page, event: object) {
    const { body, signature } = signedEvent(event);
    return page.request.post("/api/webhooks/stripe", {
      data: body,
      headers: {
        "content-type": "application/json",
        "stripe-signature": signature,
      },
    });
  }

  function completed(
    orderId: string,
    amount: number,
    pi: string,
    id = eventId(),
  ) {
    return {
      id,
      object: "event",
      type: "checkout.session.completed",
      api_version: "2025-09-30.clover",
      created: Math.floor(Date.now() / 1000),
      data: {
        object: {
          id: `cs_test_e2e_${orderId.slice(0, 8)}`,
          object: "checkout.session",
          payment_status: "paid",
          payment_intent: pi,
          amount_total: amount,
          total_details: { amount_tax: 0 },
          metadata: { order_id: orderId },
          client_reference_id: orderId,
          customer_details: { email: null },
        },
      },
    };
  }

  test("E04 · compra de D01: el webhook firmado crea pedido, comisión y licencia una sola vez", async ({
    page,
    context,
    browser,
  }, info) => {
    const creatorId = await ensureUser(
      uniqueEmail("e04-creador", info.project.name),
      "creator",
    );
    await enableCharges(creatorId);
    const buyerEmail = uniqueEmail("e04-comprador", info.project.name);
    const buyerId = await ensureUser(buyerEmail);
    const d01 = await publishDemo({
      browser,
      creatorId,
      slug: "project-control-studio",
      token: tokenFor("e04"),
    });
    const order = await openOrder(buyerId, d01.id);
    expect(order.amount_cents).toBe(2900);
    const pi = `pi_e2e_${order.order_id.replace(/-/g, "").slice(0, 16)}`;

    // Firma mal: se rechaza y no cambia nada.
    const forged = await page.request.post("/api/webhooks/stripe", {
      data: JSON.stringify(completed(order.order_id, 2900, pi)),
      headers: { "stripe-signature": "t=1,v1=falsa" },
    });
    expect(forged.status()).toBe(400);

    // Evento verificado, repetido y reenviado con otro id.
    const event = completed(order.order_id, 2900, pi);
    expect((await (await postEvent(page, event)).json()).status).toBe(
      "processed",
    );
    expect((await (await postEvent(page, event)).json()).status).toBe(
      "duplicate",
    );
    expect(
      (
        await (
          await postEvent(page, completed(order.order_id, 2900, pi))
        ).json()
      ).status,
    ).toBe("processed");

    const db = admin();
    const { data: paid } = await db
      .from("orders")
      .select("status, amount_cents, platform_fee_cents")
      .eq("artifact_id", d01.id);
    expect(paid).toEqual([
      { status: "paid", amount_cents: 2900, platform_fee_cents: 580 },
    ]);
    const { data: rights } = await db
      .from("entitlements")
      .select("order_id")
      .eq("artifact_id", d01.id);
    expect(rights).toEqual([{ order_id: order.order_id }]);
    const { data: entries } = await db
      .from("ledger_entries")
      .select("kind, ledger_lines (account, debit_cents, credit_cents)")
      .eq("order_id", order.order_id)
      .order("id");
    expect(entries?.map((e) => e.kind)).toEqual(["sale", "transfer"]);
    const sale = entries![0].ledger_lines as {
      account: string;
      debit_cents: number;
      credit_cents: number;
    }[];
    const line = (account: string) => sale.find((l) => l.account === account);
    expect(line("stripe_balance")?.debit_cents).toBe(2900);
    expect(line("fee_revenue")?.credit_cents).toBe(580);
    expect(line("creator_payable")?.credit_cents).toBe(2320);
    const { data: art } = await db
      .from("artifacts")
      .select("sales_count")
      .eq("id", d01.id)
      .single();
    expect(art?.sales_count).toBe(1);

    // Descarga desde la biblioteca.
    await signIn(context, buyerEmail, BASE);
    const { bytes } = await downloadFromLibrary(page, d01.title);
    expect(sha256(bytes)).toBe(d01.sha256);
  });

  test("E09 · devolución de D01: el libro se revierte y se pierde el acceso futuro", async ({
    page,
    context,
    browser,
  }, info) => {
    const creatorId = await ensureUser(
      uniqueEmail("e09-creador", info.project.name),
      "creator",
    );
    await enableCharges(creatorId);
    const buyerEmail = uniqueEmail("e09-comprador", info.project.name);
    const buyerId = await ensureUser(buyerEmail);
    const d01 = await publishDemo({
      browser,
      creatorId,
      slug: "project-control-studio",
      token: tokenFor("e09"),
    });
    const order = await openOrder(buyerId, d01.id);
    const pi = `pi_e2e_${order.order_id.replace(/-/g, "").slice(0, 16)}`;
    expect(
      (await postEvent(page, completed(order.order_id, 2900, pi))).ok(),
    ).toBe(true);

    // Lo descarga antes de devolverlo: ese archivo ya es suyo en su equipo.
    await signIn(context, buyerEmail, BASE);
    const before = await downloadFromLibrary(page, d01.title);
    expect(sha256(before.bytes)).toBe(d01.sha256);

    const refund = {
      id: eventId(),
      object: "event",
      type: "charge.refunded",
      api_version: "2025-09-30.clover",
      created: Math.floor(Date.now() / 1000),
      data: {
        object: {
          id: `ch_e2e_${order.order_id.slice(0, 8)}`,
          object: "charge",
          payment_intent: pi,
          refunded: true,
          amount_refunded: 2900,
        },
      },
    };
    expect((await (await postEvent(page, refund)).json()).status).toBe(
      "processed",
    );
    // Repetido con otro id (Stripe reintenta): no se devuelve dos veces.
    expect(
      (await (await postEvent(page, { ...refund, id: eventId() })).json())
        .status,
    ).toBe("processed");

    const db = admin();
    const { data: o } = await db
      .from("orders")
      .select("status, refunded_cents")
      .eq("id", order.order_id)
      .single();
    expect(o).toEqual({ status: "refunded", refunded_cents: 2900 });
    const { data: entries } = await db
      .from("ledger_entries")
      .select("kind, ledger_lines (account, debit_cents, credit_cents)")
      .eq("order_id", order.order_id)
      .order("id");
    const kinds = entries?.map((e) => e.kind) ?? [];
    expect(kinds.filter((k) => k === "refund")).toHaveLength(1);
    // Cada asiento cuadra y, en total, la venta queda anulada.
    const totals = new Map<string, number>();
    for (const e of entries ?? []) {
      const lines = e.ledger_lines as {
        account: string;
        debit_cents: number;
        credit_cents: number;
      }[];
      const d = lines.reduce((s, l) => s + l.debit_cents, 0);
      const c = lines.reduce((s, l) => s + l.credit_cents, 0);
      expect(d).toBe(c);
      for (const l of lines)
        totals.set(
          l.account,
          (totals.get(l.account) ?? 0) + l.debit_cents - l.credit_cents,
        );
    }
    expect(totals.get("fee_revenue") ?? 0).toBe(0);

    // Acceso futuro revocado: ni biblioteca ni descarga.
    const { data: rights } = await db
      .from("entitlements")
      .select("buyer_id")
      .eq("artifact_id", d01.id);
    expect(rights).toEqual([]);
    await page.goto("/es/library");
    await expect(page.getByRole("heading", { name: d01.title })).toHaveCount(0);
    const buyer = await userClient(buyerEmail);
    const denied = await buyer.rpc("request_download", { target: d01.id });
    expect(denied.error?.code).toBe("42501");
    // Lo ya descargado no se puede borrar del equipo de la persona.
    expect(sha256(before.bytes)).toBe(d01.sha256);
  });
});
