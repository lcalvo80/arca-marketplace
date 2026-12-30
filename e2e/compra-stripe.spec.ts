import { expect, test, type Frame, type Page } from "@playwright/test";
import Stripe from "stripe";
import {
  admin,
  ensureUser,
  sessionsEnabled,
  signIn,
  uniqueEmail,
} from "./support/supabase";
import { publishDemo, signedEvent, webhookSecret } from "./support/demos";
import { accountReadiness } from "../src/lib/stripe/accounts";

/*
 * Compra real con Stripe en modo prueba (C2, T21). A diferencia de E04 y E09,
 * aquí no se simula nada de Stripe: la web abre la página de pago de Stripe,
 * se paga con la tarjeta de prueba 4242, Stripe crea el cargo con destino al
 * creador, y el reembolso se hace desde /admin con la API real.
 *
 * Lo único que no llega solo son los avisos (webhooks): en CI y en local la web
 * no tiene una URL pública. La prueba lee el evento real en la API de Stripe y
 * se lo entrega a la web firmado con el secreto local (E2E_STRIPE_WEBHOOK_SECRET),
 * como haría `stripe listen`.
 *
 * Necesita, además del Supabase de pruebas:
 * - E2E_STRIPE_SECRET_KEY: clave de Stripe en modo prueba (la misma que
 *   STRIPE_SECRET_KEY de la web). Con permiso de escritura en Accounts si no se
 *   da E2E_STRIPE_DESTINATION.
 * - E2E_STRIPE_DESTINATION (opcional): cuenta conectada de pruebas con
 *   transferencias activas. Sin ella, la prueba crea o reutiliza una.
 * - La web arrancada con STRIPE_EVENT_SCOPE=e2e: sus pagos llevan esa marca y
 *   la web de `dev`, que comparte la cuenta de Stripe, los ignora.
 */

const stripeKey = process.env.E2E_STRIPE_SECRET_KEY;
const SCOPE = "e2e";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";

test.skip(!sessionsEnabled, "Sin Supabase de pruebas (E2E_SUPABASE_URL)");
test.skip(
  !stripeKey?.startsWith("sk_test_") && !stripeKey?.startsWith("rk_test_"),
  "Sin clave de Stripe en modo prueba (E2E_STRIPE_SECRET_KEY)",
);
test.skip(
  !webhookSecret,
  "Sin secreto de webhook local (E2E_STRIPE_WEBHOOK_SECRET)",
);
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "Solo en escritorio");
});
// Stripe tarda unos segundos en cada paso (página de pago, eventos).
test.setTimeout(180_000);

const stripe = () => new Stripe(stripeKey!);
const PURPOSE = "e2e-compra-stripe";

/**
 * Cuenta conectada de pruebas que ya puede recibir transferencias. Se reutiliza
 * entre ejecuciones para no llenar la cuenta de Stripe de creadores falsos.
 */
async function destinationAccount(): Promise<string> {
  const given = process.env.E2E_STRIPE_DESTINATION?.trim();
  if (given) return given;
  const s = stripe();
  const transfersActive = async (id: string) => {
    const a = await s.v2.core.accounts.retrieve(id, {
      include: ["configuration.recipient", "requirements"],
    });
    return {
      active: accountReadiness(a).transfers,
      due: a.requirements?.entries?.map((e) => e.description) ?? [],
    };
  };
  // Stripe da como mucho 20 cuentas por página; el SDK pasa de página solo.
  for await (const a of s.v2.core.accounts.list({
    limit: 20,
    applied_configurations: ["recipient"],
  })) {
    if (a.metadata?.proposito !== PURPOSE) continue;
    if ((await transfersActive(a.id)).active) return a.id;
  }

  // Igual que las cuentas de los creadores (recipient, comisiones y saldos
  // negativos a cargo de Glivik), pero sin panel de Stripe: así la prueba da
  // los datos por API. «address_full_match» y la fecha 1901-01-01 son datos
  // de prueba de Stripe que verifican al momento.
  const account = await s.v2.core.accounts.create({
    contact_email: "e2e-creador@example.com",
    display_name: "Creador de prueba (e2e)",
    dashboard: "none",
    identity: {
      country: "es",
      entity_type: "individual",
      attestations: {
        terms_of_service: {
          account: { date: new Date().toISOString(), ip: "8.8.8.8" },
        },
      },
      individual: {
        given_name: "Prueba",
        surname: "Automatica",
        email: "e2e-creador@example.com",
        phone: "+34600000000",
        date_of_birth: { day: 1, month: 1, year: 1901 },
        address: {
          line1: "address_full_match",
          city: "Madrid",
          postal_code: "28001",
          country: "es",
        },
      },
    },
    defaults: {
      // Sin web, Stripe deja las transferencias restringidas.
      profile: { business_url: "https://glivik.com" },
      responsibilities: {
        fees_collector: "application",
        losses_collector: "application",
      },
    },
    configuration: {
      recipient: {
        capabilities: {
          stripe_balance: { stripe_transfers: { requested: true } },
        },
      },
    },
    metadata: { proposito: PURPOSE },
  });
  let state = await transfersActive(account.id);
  for (let i = 0; i < 30 && !state.active; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    state = await transfersActive(account.id);
  }
  if (state.active) return account.id;
  throw new Error(
    `La cuenta de pruebas ${account.id} no activó las transferencias: ${JSON.stringify(state.due)}`,
  );
}

/**
 * Espera al evento real de Stripe y se lo entrega a la web firmado con el
 * secreto local. Devuelve el evento.
 */
async function deliver(
  page: Page,
  type: Stripe.Event.Type,
  match: (object: Record<string, unknown>) => boolean,
  since: number,
): Promise<Stripe.Event> {
  const s = stripe();
  let found: Stripe.Event | undefined;
  for (let i = 0; i < 45 && !found; i++) {
    const { data } = await s.events.list({
      type,
      created: { gte: since },
      limit: 50,
    });
    found = data.find((e) =>
      match(e.data.object as unknown as Record<string, unknown>),
    );
    if (!found) await new Promise((r) => setTimeout(r, 2000));
  }
  if (!found) throw new Error(`Stripe no generó ${type} a tiempo`);
  const { body, signature } = signedEvent(found);
  const res = await page.request.post("/api/webhooks/stripe", {
    data: body,
    headers: {
      "content-type": "application/json",
      "stripe-signature": signature,
    },
  });
  expect(res.ok(), `Webhook ${type}: ${await res.text()}`).toBe(true);
  return found;
}

/** Rellena la página de pago alojada de Stripe con la tarjeta 4242. */
/** Marco (iframe) de la página de Stripe que contiene `selector`. */
async function stripeFrame(
  page: Page,
  selector: string,
  tries = 120,
): Promise<Frame> {
  for (let i = 0; i < tries; i++) {
    for (const frame of page.frames()) {
      if (await frame.$(selector).catch(() => null)) return frame;
    }
    await page.waitForTimeout(500);
  }
  throw new Error(`La página de Stripe no muestra ${selector}`);
}

/**
 * Paga en la página de Stripe con la tarjeta de prueba 4242. El formulario va
 * dentro de marcos de Stripe (Payment Element): moneda, «Tarjeta», datos y
 * «Pagar». El correo ya viene puesto por la web (`customer_email`).
 */
async function payOnStripe(page: Page) {
  await page.waitForURL((url) => url.hostname === "checkout.stripe.com", {
    timeout: 60_000,
  });
  await stripeFrame(page, '[data-testid="payment-form-submit-button"]');
  // Con precio adaptable, Stripe puede ofrecer otra moneda: se paga en euros.
  // Al cambiarla, Stripe vuelve a pintar el formulario.
  const currency = await stripeFrame(page, "#currency-eur", 4).catch(
    () => null,
  );
  if (currency && !(await currency.locator("#currency-eur").isChecked())) {
    await currency.locator('label[for="currency-eur"]').click();
    await page.waitForTimeout(2_000);
  }
  const form = await stripeFrame(
    page,
    '[data-testid="payment-form-submit-button"]',
  );
  const number = form.locator("#payment-numberInput");
  if (!(await number.isVisible().catch(() => false))) {
    await form.getByRole("button", { name: /^(Tarjeta|Card)/ }).click();
  }
  await number.waitFor({ state: "visible", timeout: 30_000 });
  await number.fill("4242 4242 4242 4242");
  await form.locator("#payment-expiryInput").fill("12 / 34");
  await form.locator("#payment-cvcInput").fill("123");
  const holder = form.locator("#payment-nameInput");
  if (await holder.isVisible().catch(() => false)) {
    await holder.fill("Comprador de Prueba");
  }
  const country = form.locator("#payment-countryInput");
  if (await country.isVisible().catch(() => false)) {
    await country.selectOption("ES");
  }
  const postal = form.locator("#payment-postalCodeInput");
  if (await postal.isVisible().catch(() => false)) await postal.fill("28001");
  // Sin guardar datos en Link: si se marca, pide un móvil.
  const link = form.locator("#payment-linkOptInInput");
  if (await link.isChecked().catch(() => false)) {
    await form.getByText(/Guardar mi información|Save my information/).click();
  }
  await form.locator('[data-testid="payment-form-submit-button"]').click();
  await page.waitForURL((url) => url.href.startsWith(BASE), {
    timeout: 90_000,
  });
}

test("C2 · compra real con Stripe en modo prueba, aviso, licencia y reembolso desde /admin", async ({
  page,
  context,
  browser,
}, info) => {
  const since = Math.floor(Date.now() / 1000) - 5;
  const destination = await destinationAccount();

  const creatorId = await ensureUser(
    uniqueEmail("c2-creador", info.project.name),
    "creator",
  );
  const { error: chargesError } = await admin()
    .from("profiles")
    .update({
      stripe_account_id: destination,
      charges_enabled: true,
      payouts_enabled: true,
    })
    .eq("id", creatorId);
  // La cuenta de pruebas se reutiliza: si otro creador la tenía, se le quita.
  if (chargesError?.code === "23505") {
    await admin()
      .from("profiles")
      .update({ stripe_account_id: null })
      .eq("stripe_account_id", destination);
    const retry = await admin()
      .from("profiles")
      .update({
        stripe_account_id: destination,
        charges_enabled: true,
        payouts_enabled: true,
      })
      .eq("id", creatorId);
    if (retry.error) throw new Error(retry.error.message);
  } else if (chargesError) {
    throw new Error(chargesError.message);
  }

  const d01 = await publishDemo({
    browser,
    creatorId,
    slug: "project-control-studio",
    token: `c2${Date.now().toString(36)}`,
  });

  // 1. El comprador confirma la compra en Glivik y paga en Stripe.
  const buyerEmail = uniqueEmail("c2-comprador", info.project.name);
  const buyerId = await ensureUser(buyerEmail);
  await signIn(context, buyerEmail, BASE);
  await page.goto(`/es/comprar/${d01.slug}`);
  await page
    .getByLabel(
      "Solicito acceso inmediato al contenido digital y acepto que pierdo mi derecho de desistimiento.",
    )
    .check();
  await page.getByRole("button", { name: /Comprar y pagar/ }).click();
  await payOnStripe(page);
  await expect(page).toHaveURL(/\/es\/pedidos\/[0-9a-f-]+\?pagado=1/);

  const db = admin();
  const { data: order } = await db
    .from("orders")
    .select("id, status, amount_cents, platform_fee_cents")
    .eq("artifact_id", d01.id)
    .eq("buyer_id", buyerId)
    .single();
  expect(order).toMatchObject({ amount_cents: 2900, platform_fee_cents: 580 });

  // 2. El aviso real de Stripe confirma el pago: pedido pagado y licencia.
  const completed = await deliver(
    page,
    "checkout.session.completed",
    (o) =>
      (o.metadata as Record<string, string> | null)?.order_id === order!.id,
    since,
  );
  const session = completed.data.object as Stripe.Checkout.Session;
  expect(session.metadata?.scope).toBe(SCOPE);
  expect(session.payment_status).toBe("paid");
  expect(session.amount_total).toBe(2900);

  const { data: paid } = await db
    .from("orders")
    .select("status, stripe_payment_intent_id")
    .eq("id", order!.id)
    .single();
  expect(paid?.status).toBe("paid");
  const { data: rights } = await db
    .from("entitlements")
    .select("order_id")
    .eq("artifact_id", d01.id)
    .eq("buyer_id", buyerId);
  expect(rights).toEqual([{ order_id: order!.id }]);
  await page.reload();
  await expect(page.getByText("¡Gracias por tu compra!")).toBeVisible();

  // En Stripe: cargo con destino al creador y comisión de Glivik (20 %).
  const intent = await stripe().paymentIntents.retrieve(
    paid!.stripe_payment_intent_id!,
    {
      expand: ["latest_charge"],
    },
  );
  expect(intent.transfer_data?.destination).toBe(destination);
  expect(intent.application_fee_amount).toBe(580);
  expect(intent.metadata.scope).toBe(SCOPE);

  // 3. Reembolso desde /admin: Stripe devuelve el dinero y recupera la parte
  //    del creador; el aviso quita el acceso.
  const adminEmail = uniqueEmail("c2-admin", info.project.name);
  await ensureUser(adminEmail, "admin");
  await context.clearCookies();
  await signIn(context, adminEmail, BASE);
  await page.goto("/es/admin/pedidos");
  const row = page.getByRole("listitem").filter({ hasText: d01.title });
  await row.getByRole("button", { name: "Reembolsar…" }).click();
  await row
    .getByLabel("Motivo (queda en la auditoría)")
    .fill("Prueba automática C2: reembolso total");
  await row.getByRole("button", { name: /^Reembolsar \d/ }).click();
  await expect(row.getByRole("status")).toBeVisible({ timeout: 60_000 });

  const charge = intent.latest_charge as Stripe.Charge;
  await deliver(
    page,
    "charge.refunded",
    (o) => o.id === charge.id && o.refunded === true,
    since,
  );
  const { data: refunded } = await db
    .from("orders")
    .select("status, refunded_cents")
    .eq("id", order!.id)
    .single();
  expect(refunded).toEqual({ status: "refunded", refunded_cents: 2900 });
  const { data: after } = await db
    .from("entitlements")
    .select("order_id")
    .eq("artifact_id", d01.id)
    .eq("buyer_id", buyerId);
  expect(after).toEqual([]);

  // En Stripe: dinero devuelto y la transferencia al creador revertida. El
  // cargo se vuelve a leer: justo tras el pago puede no traer aún la
  // transferencia, porque Stripe la añade un instante después.
  const settled = await stripe().charges.retrieve(charge.id);
  const transferId =
    typeof settled.transfer === "string"
      ? settled.transfer
      : settled.transfer?.id;
  expect(transferId).toBeTruthy();
  const transfer = await stripe().transfers.retrieve(transferId!);
  expect(transfer.amount_reversed).toBe(transfer.amount);
});
