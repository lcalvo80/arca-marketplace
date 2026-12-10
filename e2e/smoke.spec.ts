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
  expect((await manifest.json()).name).toContain("Glivik");
  for (const path of [
    "/icon.svg",
    "/favicon.ico",
    "/apple-icon.png",
    "/brand/icon-512.png",
  ]) {
    expect((await request.get(path)).ok(), path).toBeTruthy();
  }
});

test("la plantilla del paquete se descarga como .zip (PKG-06)", async ({
  request,
}) => {
  const res = await request.get("/plantilla-paquete.zip");
  expect(res.ok()).toBeTruthy();
  expect(res.headers()["content-type"]).toBe("application/zip");
  expect(res.headers()["content-disposition"]).toContain(
    "glivik-plantilla-paquete.zip",
  );
  const body = await res.body();
  // Firma local de un ZIP: «PK\x03\x04».
  expect([...body.subarray(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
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

    for (const path of [
      "/",
      "/brand",
      "/press",
      "/login",
      "/explore",
      "/explore?q=zzzz",
      "/a/no-existe",
      "/creators",
      "/categories",
      "/categories/productividad",
      "/how-it-works",
      "/help",
      "/waitlist",
      "/legal/terminos",
      "/legal/cookies",
    ]) {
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
  const input = dialog.getByPlaceholder(
    "Busca artefactos o escribe un comando…",
  );
  await input.fill("marca");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/brand$/);

  // Una búsqueda que no es una página lleva al catálogo con la búsqueda puesta.
  await page.keyboard.press("Control+k");
  await input.fill("planificador");
  await expect(
    dialog.getByRole("option", {
      name: /Buscar «planificador» en el catálogo/,
    }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/explore\?q=planificador$/);
});

test.describe("acceso", () => {
  for (const path of [
    "/library",
    "/dashboard",
    "/dashboard/ventas",
    "/dashboard/cobros",
    "/pedidos",
    "/favoritos",
    "/library/licencia/11111111-1111-4111-8111-111111111111",
    "/pedidos/11111111-1111-4111-8111-111111111111",
    "/comprar/panel-de-gastos",
    "/dashboard/artefactos/11111111-1111-4111-8111-111111111111",
    "/admin",
    "/admin/revision/11111111-1111-4111-8111-111111111111",
    "/admin/usuarios",
    "/admin/auditoria",
    "/admin/pedidos",
    "/admin/categorias",
    "/onboarding/creador",
    "/account/tickets",
    "/account/tickets/nuevo",
    "/dashboard/soporte",
    "/admin/soporte",
  ]) {
    test(`${path} sin sesión redirige al login y recuerda la ruta`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page).toHaveURL(
        new RegExp(`/login\\?next=${encodeURIComponent(path)}$`),
      );
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Entra en Glivik",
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

  test("el enlace por correo sin token vuelve al login con aviso", async ({
    page,
  }) => {
    await page.goto("/auth/confirm?next=//evil.com");
    await expect(page).toHaveURL(/\/login\?error=callback$/);
  });
});

test.describe("catálogo", () => {
  test("/explore conserva los filtros en la URL y los muestra", async ({
    page,
  }) => {
    await page.goto("/explore?q=kanban&price=free&sort=new");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Explorar",
    );
    // En el móvil los filtros viven en un panel lateral: se abre primero.
    const mobileTrigger = page.getByRole("button", { name: /^Filtros/ });
    let filters = page.getByRole("complementary", { name: "Filtros" });
    // Los resultados llegan en streaming: esperar a que aparezca uno de los dos.
    await expect(mobileTrigger.or(filters).first()).toBeVisible();
    if (await mobileTrigger.isVisible()) {
      await expect(mobileTrigger).toHaveText("Filtros (2)");
      filters = page.getByRole("dialog", { name: "Filtros" });
      // Si se pulsa antes de que la página esté lista, se vuelve a pulsar.
      await expect(async () => {
        if (!(await filters.isVisible())) await mobileTrigger.click();
        await expect(filters).toBeVisible({ timeout: 1000 });
      }).toPass();
    }
    await expect(filters.getByLabel("Buscar", { exact: true })).toHaveValue(
      "kanban",
    );
    await expect(filters.getByLabel("Ordenar por")).toHaveValue("new");
    await expect(filters.getByRole("radio", { name: "Gratis" })).toBeChecked();
  });

  test("los filtros no válidos no rompen la página", async ({ page }) => {
    const res = await page.goto("/explore?sort=drop&price=x&page=-1");
    expect(res?.status()).toBe(200);
    await expect(page.getByLabel("Ordenar por")).toHaveValue("relevance");
  });

  test("un artefacto o creador inexistente muestra «no encontrado»", async ({
    page,
  }) => {
    for (const path of ["/a/no-existe", "/c/nadie_aqui", "/a/..%2F..%2Fetc"]) {
      await page.goto(path);
      await expect(page.getByText("Aquí no hay nada")).toBeVisible();
    }
  });

  test("la vista previa inexistente da 404 y siempre va aislada", async ({
    request,
  }) => {
    const res = await request.get("/preview/no-existe");
    expect(res.status()).toBe(404);
    const csp = res.headers()["content-security-policy"];
    expect(csp).toContain("sandbox allow-scripts");
    expect(csp).not.toContain("allow-same-origin");
    expect(csp).toContain("connect-src 'none'");
    expect(res.headers()["set-cookie"]).toBeUndefined();
  });

  test("la vista previa de un borrador ajeno da 404, privada y aislada", async ({
    request,
  }) => {
    const res = await request.get(
      "/preview/borrador/11111111-1111-4111-8111-111111111111",
    );
    expect(res.status()).toBe(404);
    expect(res.headers()["cache-control"]).toBe("no-store");
    expect(res.headers()["content-security-policy"]).toContain(
      "sandbox allow-scripts",
    );
  });

  test("el webhook de Stripe no hace nada con los pagos apagados", async ({
    request,
  }) => {
    const res = await request.post("/api/webhooks/stripe", {
      data: "{}",
      headers: { "stripe-signature": "t=1,v1=falsa" },
    });
    expect(res.status()).toBe(503);
  });

  test("la API de búsqueda ignora consultas cortas", async ({ request }) => {
    const res = await request.get("/api/search?q=a");
    expect(res.ok()).toBeTruthy();
    expect(await res.json()).toEqual({ results: [] });
  });
});

test.describe("SEO", () => {
  test("robots.txt bloquea la indexación fuera de producción", async ({
    request,
  }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain("Disallow: /");
  });

  test("sitemap.xml es XML válido con la portada y Explorar", async ({
    request,
  }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).toContain("<urlset");
    expect(xml).toMatch(/<loc>[^<]+\/explore<\/loc>/);
  });

  test("la imagen OG de un artefacto inexistente cae en la de marca", async ({
    request,
  }) => {
    const res = await request.get("/a/no-existe/opengraph-image");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
  });
});

test.describe("legal y crecimiento", () => {
  test("el aviso de cookies pide elegir y recuerda la elección", async ({
    page,
    context,
  }) => {
    await page.goto("/");
    const banner = page.getByRole("region", { name: "Cookies" });
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "Rechazar" }).click();
    await expect(banner).toBeHidden();
    const consent = (await context.cookies()).find(
      (c) => c.name === "glivik_consent",
    );
    expect(consent?.value).toBe("v1.analytics=0");
    await page.reload();
    await expect(page.getByRole("region", { name: "Cookies" })).toBeHidden();
    await page.goto("/legal/cookies");
    await expect(
      page.getByText("Has rechazado las cookies de medición."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Aceptar medición" }).click();
    await expect(
      page.getByText("Has aceptado las cookies de medición."),
    ).toBeVisible();
  });

  for (const slug of [
    "terminos",
    "privacidad",
    "cookies",
    "acuerdo-creador",
    "reembolsos",
    "aviso-legal",
  ]) {
    test(`/legal/${slug} se marca como borrador y no se indexa`, async ({
      page,
    }) => {
      await page.goto(`/legal/${slug}`);
      await expect(page.locator("h1")).toBeVisible();
      await expect(
        page.getByText("Borrador — revisar con abogado"),
      ).toBeVisible();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/,
      );
    });
  }

  test("un texto legal inexistente muestra «no encontrado»", async ({
    page,
  }) => {
    await page.goto("/legal/no-existe");
    await expect(page.getByText("Aquí no hay nada")).toBeVisible();
  });

  test("el pie enlaza a los textos legales", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("navigation", { name: "Pie de página" });
    await expect(
      footer.getByRole("link", { name: "Privacidad" }),
    ).toHaveAttribute("href", "/es/legal/privacidad");
  });

  test("/creators lleva la invitación al alta y a la lista de espera", async ({
    page,
  }) => {
    await page.goto("/creators?ref=Ana_Demo&utm_source=x");
    await expect(
      page.getByRole("link", { name: "Empieza a vender" }),
    ).toHaveAttribute("href", "/es/onboarding/creador?ref=ana_demo");
    await expect(page.locator('input[name="ref"]')).toHaveValue("ana_demo");
    await expect(page.locator('input[name="utm_source"]')).toHaveValue("x");
    await expect(page.locator('input[name="source"]')).toHaveValue("creators");
  });

  test("las imágenes del kit solo existen para artefactos publicados", async ({
    request,
  }) => {
    expect((await request.get("/a/no-existe/kit/square")).status()).toBe(404);
    expect((await request.get("/a/no-existe/kit/story")).status()).toBe(404);
  });
});

test.describe("idiomas", () => {
  test("una URL sin idioma va al del navegador", async ({ browser }) => {
    const context = await browser.newContext({ locale: "en-US" });
    const page = await context.newPage();
    await page.goto("/explore?q=kanban");
    await expect(page).toHaveURL(/\/en\/explore\?q=kanban$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await context.close();
  });

  test("el selector cambia de idioma y se recuerda", async ({ page }) => {
    await page.goto("/es/explore");
    await page.waitForLoadState("networkidle");
    await page
      .getByRole("button", { name: "Cambiar idioma (ahora: español)" })
      .click();
    await page.getByRole("menuitem", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\/explore$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    // La siguiente URL sin idioma sigue en inglés (cookie del selector).
    await page.goto("/creators");
    await expect(page).toHaveURL(/\/en\/creators$/);
  });

  test("las páginas declaran sus versiones en otros idiomas", async ({
    page,
  }) => {
    await page.goto("/en/explore");
    await expect(
      page.locator('link[rel="alternate"][hreflang="es"]'),
    ).toHaveAttribute("href", /\/es\/explore$/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/en\/explore$/,
    );
  });

  test("los textos legales avisan de que solo están en español", async ({
    page,
  }) => {
    await page.goto("/en/legal/privacidad");
    await expect(
      page.getByText("This legal text is only available in Spanish."),
    ).toBeVisible();
    await expect(page.locator("article")).toHaveAttribute("lang", "es");
  });
});

test.describe("seguridad", () => {
  test("las páginas llevan las cabeceras de seguridad", async ({ request }) => {
    const res = await request.get("/es");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).not.toContain("unsafe-eval");
    expect(h["strict-transport-security"]).toContain("max-age=");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"]).toContain("camera=()");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("la vista previa conserva su política aislada", async ({ request }) => {
    const res = await request.get("/preview/no-existe");
    const csp = res.headers()["content-security-policy"];
    expect(csp).toContain("sandbox");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(res.headers()["x-frame-options"]).toBeUndefined();
  });
});

test.describe("navegación móvil", () => {
  test("la barra inferior sale solo en móvil y lleva a Explorar", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/es");
    const nav = page.getByRole("navigation", { name: "Navegación principal" });
    if (!isMobile) {
      await expect(nav).toBeHidden();
      return;
    }
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("link", { name: "Inicio" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const explore = nav.getByRole("link", { name: "Explorar" });
    const box = await explore.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    await explore.click();
    await expect(page).toHaveURL(/\/es\/explore/);
    await expect(explore).toHaveAttribute("aria-current", "page");
  });

  test("la imagen para compartir una categoría es un PNG", async ({
    request,
  }) => {
    const res = await request.get("/api/og/categoria/productividad?lang=en");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  });
});

test.describe("navegación V2.0 (CAT-01)", () => {
  test("el menú de escritorio lleva a Categorías, Cómo funciona y Ayuda", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "En móvil el menú es la barra inferior");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Menú" });
    await nav.getByRole("link", { name: "Categorías" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Categorías",
    );
    // Sin base de datos (CI de humo) la lista puede estar vacía: aquí solo se prueba el menú.
    await nav.getByRole("link", { name: "Ayuda" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Centro de ayuda",
    );
    await nav.getByRole("link", { name: "Cómo funciona" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Cómo funciona",
    );
  });

  test("una categoría retirada redirige a la nueva y una inexistente muestra «no encontrado»", async ({
    page,
  }) => {
    await page.goto("/categories/datos");
    await expect(page).toHaveURL(/\/categories\/utilidades$/);
    await page.goto("/categories/no-existe");
    await expect(page.getByText("Aquí no hay nada")).toBeVisible();
  });
});
