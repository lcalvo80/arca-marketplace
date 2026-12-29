import { expect, test, type Page } from "@playwright/test";
import {
  admin,
  ensureUser,
  sessionsEnabled,
  signIn,
  uniqueEmail,
} from "./support/supabase";

/*
 * Parar las ventas, piloto por invitación e indicadores (GTM-04, GTM-05,
 * TST-05). Los dos interruptores valen para toda la web, así que estas pruebas
 * van en su propio archivo, de una en una y solo en escritorio: a la vez que
 * otras, las harían fallar. La web necesita CHECKOUT_ENABLED=1 y claves de
 * Stripe de mentira (ver ci.yml); no sale nada a internet.
 */
test.skip(!sessionsEnabled, "Sin Supabase de pruebas (E2E_SUPABASE_URL)");
test.skip(
  process.env.CHECKOUT_ENABLED !== "1",
  "Sin compras activadas (CHECKOUT_ENABLED)",
);
test.describe.configure({ mode: "serial" });
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "Solo en escritorio");
});

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const PAID = "/es/a/calculadora-de-precios";
const FREE = "/es/a/formateador-json";

/** Deja la web abierta aunque una prueba falle a medias. */
async function openEverything() {
  if (!sessionsEnabled) return;
  const { error } = await admin()
    .from("platform_settings")
    .update({ sales_paused: false, pilot_only: false })
    .eq("id", true);
  if (error) throw new Error(error.message);
}
test.beforeAll(openEverything);
test.afterAll(openEverything);

const visible = (page: Page, text: string | RegExp) =>
  page.getByText(text).filter({ visible: true }).first();
const buyButton = (page: Page, name: string) =>
  page.getByRole("button", { name }).filter({ visible: true }).first();

test("el admin detiene las ventas, nadie puede empezar a pagar y las reanuda", async ({
  page,
  context,
  browser,
}, info) => {
  const adminEmail = uniqueEmail("admin-ventas", info.project.name);
  const buyerEmail = uniqueEmail("comprador-ventas", info.project.name);
  await ensureUser(adminEmail, "admin");
  await ensureUser(buyerEmail);
  await signIn(context, adminEmail, BASE);
  const buyer = await browser.newContext({ locale: "es-ES" });
  await signIn(buyer, buyerEmail, BASE);
  const shop = await buyer.newPage();
  await shop.goto(PAID);
  await expect(shop.getByText(/Hemos detenido las ventas/)).toHaveCount(0);

  await page.goto("/es/admin/lanzamiento");
  await page
    .getByLabel("Motivo")
    .fill("Prueba: revisamos un fallo en los cobros");
  await page.getByRole("button", { name: "Detener las ventas" }).click();
  await expect(
    page.getByRole("button", { name: "Reanudar las ventas" }),
  ).toBeVisible();

  await shop.goto(PAID);
  await expect(visible(shop, /Hemos detenido las ventas/)).toBeVisible();
  await shop.goto("/es/comprar/calculadora-de-precios");
  await expect(visible(shop, /No se te ha cobrado nada/)).toBeVisible();
  // Lo gratuito se sigue consiguiendo.
  await shop.goto(FREE);
  await expect(buyButton(shop, "Conseguir gratis")).toBeEnabled();

  await page.getByLabel("Motivo").fill("Prueba: el fallo está corregido");
  await page.getByRole("button", { name: "Reanudar las ventas" }).click();
  await expect(
    page.getByRole("button", { name: "Detener las ventas" }),
  ).toBeVisible();
  await shop.goto(PAID);
  await expect(shop.getByText(/Hemos detenido las ventas/)).toHaveCount(0);
  await buyer.close();
});

test("con el piloto cerrado solo participan las personas invitadas", async ({
  page,
  context,
  browser,
}, info) => {
  const adminEmail = uniqueEmail("admin-piloto", info.project.name);
  const guestEmail = uniqueEmail("invitada", info.project.name);
  const otherEmail = uniqueEmail("sin-invitar", info.project.name);
  await ensureUser(adminEmail, "admin");
  await ensureUser(guestEmail);
  await ensureUser(otherEmail);
  await signIn(context, adminEmail, BASE);

  await page.goto("/es/admin/lanzamiento");
  await page.getByLabel("Correos").fill(guestEmail);
  await page.getByRole("button", { name: "Invitar" }).click();
  await expect(page.getByText(/Persona invitada/)).toBeVisible();
  await page
    .getByRole("button", { name: "Limitar a personas invitadas" })
    .click();
  await expect(
    page.getByRole("button", { name: "Abrir a todos" }),
  ).toBeVisible();

  const other = await browser.newContext({ locale: "es-ES" });
  await signIn(other, otherEmail, BASE);
  const otherPage = await other.newPage();
  await otherPage.goto(FREE);
  await expect(
    visible(otherPage, /en pruebas solo para personas invitadas/),
  ).toBeVisible();
  await expect(buyButton(otherPage, "Conseguir gratis")).toBeDisabled();
  await otherPage.goto("/es/onboarding/creador");
  await expect(
    visible(otherPage, /solo pueden publicar los creadores invitados/),
  ).toBeVisible();
  await other.close();

  const guest = await browser.newContext({ locale: "es-ES" });
  await signIn(guest, guestEmail, BASE);
  const guestPage = await guest.newPage();
  await guestPage.goto(FREE);
  await buyButton(guestPage, "Conseguir gratis").click();
  await expect(guestPage).toHaveURL(/conseguido=1/);
  await guest.close();

  await page
    .getByRole("button", { name: `Retirar la invitación de ${guestEmail}` })
    .click();
  await expect(page.getByText(guestEmail)).toHaveCount(0);
  await page.getByRole("button", { name: "Abrir a todos" }).click();
  await expect(
    page.getByRole("button", { name: "Limitar a personas invitadas" }),
  ).toBeVisible();
});

test("cada persona del equipo ve sus indicadores y el informe solo lo baja finanzas", async ({
  page,
  context,
  browser,
}, info) => {
  const adminEmail = uniqueEmail("admin-kpi", info.project.name);
  const modEmail = uniqueEmail("mod-kpi", info.project.name);
  await ensureUser(adminEmail, "admin");
  await ensureUser(modEmail);
  await signIn(context, adminEmail, BASE);

  await page.goto("/es/admin/usuarios");
  await page.getByLabel("Usuario o correo").fill(modEmail);
  await page.getByLabel("Rol", { exact: true }).selectOption("moderator");
  await page.getByRole("button", { name: "Conceder" }).click();
  await expect(page.getByText("Rol concedido.")).toBeVisible();

  await page.goto("/es/admin/indicadores");
  for (const name of [
    "Pendiente ahora",
    "Dinero por mes",
    "Catálogo y personas",
  ])
    await expect(page.getByRole("heading", { name })).toBeVisible();
  const report = await context.request.get(`${BASE}/admin/indicadores/informe`);
  expect(report.status()).toBe(200);
  expect(await report.text()).toContain("ventas_netas_centimos");

  const mod = await browser.newContext({ locale: "es-ES" });
  await signIn(mod, modEmail, BASE);
  const modPage = await mod.newPage();
  await modPage.goto("/es/admin/indicadores");
  await expect(
    modPage.getByRole("heading", { name: "Pendiente ahora" }),
  ).toBeVisible();
  await expect(
    modPage.getByRole("link", { name: "Productos por revisar" }),
  ).toBeVisible();
  await expect(modPage.getByRole("link", { name: "Devoluciones" })).toHaveCount(
    0,
  );
  await expect(
    modPage.getByRole("heading", { name: "Dinero por mes" }),
  ).toHaveCount(0);
  const denied = await mod.request.get(`${BASE}/admin/indicadores/informe`);
  expect(denied.status()).toBe(403);
  await mod.close();
});
