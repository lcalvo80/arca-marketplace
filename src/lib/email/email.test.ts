import { describe, expect, it, vi } from "vitest";
import { readEmailConfig } from "./config";
import {
  appealEmail,
  newVersionEmail,
  purchaseEmail,
  reviewResultEmail,
  saleEmail,
  reportEmail,
  securityAlertEmail,
  suspendedBuyerEmail,
  ticketEmail,
  weeklySummaryEmail,
  welcomeEmail,
} from "./messages";
import { sendEmail, sendEmailBatch } from "./send";
import { parseNetByCurrency } from "./summary";

describe("readEmailConfig", () => {
  it("sin clave o remitente, los correos están apagados", () => {
    expect(readEmailConfig({})).toBeNull();
    expect(readEmailConfig({ RESEND_API_KEY: "re_x" })).toBeNull();
    expect(
      readEmailConfig({ RESEND_API_KEY: "x", EMAIL_FROM: "a@b.c" }),
    ).toBeNull();
    expect(
      readEmailConfig({
        RESEND_API_KEY: "re_x",
        EMAIL_FROM: "Glivik <hola@glivik.test>",
      }),
    ).toEqual({
      apiKey: "re_x",
      from: "Glivik <hola@glivik.test>",
    });
  });
});

describe("purchaseEmail", async () => {
  const email = await purchaseEmail({
    title: 'Panel <script>alert("x")</script>',
    amountCents: 900,
    currency: "EUR",
    orderId: "pedido-1",
    siteUrl: "https://glivik.test/",
    locale: "es" as const,
  });

  it("enlaza a la biblioteca y al pedido", () => {
    expect(email.subject).toBe(
      'Gracias por tu compra: Panel <script>alert("x")</script>',
    );
    expect(email.text).toContain("https://glivik.test/library");
    expect(email.text).toContain("https://glivik.test/pedidos/pedido-1");
    expect(email.text).toMatch(/9\s€ \(IVA incluido\)/);
    expect(email.html).toContain('href="https://glivik.test/library"');
    expect(email.html).toContain('lang="es"');
  });

  it("escapa el título del creador en el HTML", () => {
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });

  it("lleva el aviso sobre Anthropic", () => {
    expect(email.text).toContain(
      "Glivik no está afiliada ni respaldada por Anthropic",
    );
  });
});

describe("purchaseEmail: confirmación de la renuncia (D04, art. 98.7 TRLGDCU)", () => {
  const consent = {
    waiverAcceptedAt: "2026-12-09T10:30:00Z",
    termsVersion: "terminos@2026-12-09",
    refundsVersion: "reembolsos@2026-12-09",
  };
  const base = {
    title: "Panel",
    amountCents: 900,
    currency: "EUR",
    orderId: "pedido-1",
    siteUrl: "https://glivik.test",
  } as const;

  it("confirma fecha, pérdida del desistimiento, versiones y garantía", async () => {
    const e = await purchaseEmail({ ...base, locale: "es", consent });
    expect(e.text).toContain("Confirmación de tu pedido");
    expect(e.text).toContain("9 de diciembre de 2026");
    expect(e.text).toContain("11:30");
    expect(e.text).toContain("pierdes el derecho de desistimiento de 14 días");
    expect(e.text).toContain("versión del 2026-12-09");
    expect(e.text).toContain("garantía legal");
  });

  it("en inglés", async () => {
    const e = await purchaseEmail({ ...base, locale: "en", consent });
    expect(e.text).toContain("Your order confirmation");
    expect(e.text).toContain("9 December 2026");
    expect(e.text).toContain("you lose the 14-day right of withdrawal");
    expect(e.text).toContain("legal guarantee");
  });

  it("sin consentimiento guardado no afirma nada", async () => {
    const e = await purchaseEmail({ ...base, locale: "es" });
    expect(e.text).not.toContain("desistimiento");
  });

  it("si falta la fecha de renuncia no la inventa", async () => {
    const e = await purchaseEmail({
      ...base,
      locale: "es",
      consent: { ...consent, waiverAcceptedAt: null },
    });
    expect(e.text).not.toContain("desistimiento");
    expect(e.text).toContain("versión del 2026-12-09");
  });
});

const site = "https://glivik.test";

describe("correos en inglés (C9)", () => {
  it("compra: asunto, enlaces con /en, precio y aviso en inglés", async () => {
    const e = await purchaseEmail({
      title: "Panel",
      amountCents: 900,
      currency: "EUR",
      orderId: "pedido-1",
      siteUrl: site,
      locale: "en",
    });
    expect(e.subject).toBe("Thanks for your purchase: Panel");
    expect(e.html).toContain('lang="en"');
    expect(e.html).toContain(`href="${site}/en/library"`);
    expect(e.text).toContain(`${site}/en/pedidos/pedido-1`);
    expect(e.text).toContain("not affiliated with or endorsed by Anthropic");
    expect(e.text).not.toContain("IVA");
  });

  it("bienvenida y venta en inglés", async () => {
    const w = await welcomeEmail({ name: "Ann", siteUrl: site, locale: "en" });
    expect(w.subject).toBe("Welcome to Glivik");
    expect(w.html).toContain(`href="${site}/en/explore"`);
    const s = await saleEmail({
      title: "Panel",
      netCents: 363,
      currency: "EUR",
      siteUrl: site,
      locale: "en",
    });
    expect(s.subject).toBe("You sold Panel");
  });
});

describe("resto de correos", () => {
  it("bienvenida con enlaces a explorar y a hacerse creador", async () => {
    const e = await welcomeEmail({ name: "Ana", siteUrl: site, locale: "es" });
    expect(e.subject).toBe("Te damos la bienvenida a Glivik");
    expect(e.text).toContain("Ana");
    expect(e.html).toContain(`href="${site}/explore"`);
    expect(e.html).toContain(`href="${site}/onboarding/creador"`);
  });

  it("venta: importe neto para el creador", async () => {
    const e = await saleEmail({
      title: "Panel",
      netCents: 363,
      currency: "EUR",
      siteUrl: site,
      locale: "es" as const,
    });
    expect(e.subject).toBe("Has vendido Panel");
    expect(e.text).toMatch(/3,63\s€/);
    expect(e.html).toContain(`href="${site}/dashboard/ventas"`);
  });

  it("aprobado enlaza a la ficha; rechazado, al panel con el motivo", async () => {
    const ok = await reviewResultEmail({
      title: "Panel",
      slug: "panel",
      artifactId: "a1",
      approved: true,
      siteUrl: site,
      locale: "es" as const,
    });
    expect(ok.subject).toBe("Publicado: Panel");
    expect(ok.html).toContain(`href="${site}/a/panel"`);
    expect(ok.html).toContain(`href="${site}/dashboard/artefactos/a1/kit"`);
    const no = await reviewResultEmail({
      title: "Panel",
      slug: "panel",
      artifactId: "a1",
      version: "1.2.0",
      approved: false,
      reason: "Falta <b>la</b> licencia",
      siteUrl: site,
      locale: "es" as const,
    });
    expect(no.subject).toBe("Necesita cambios: La versión 1.2.0 de Panel");
    expect(no.html).toContain(`href="${site}/dashboard/artefactos/a1"`);
    expect(no.html).not.toContain("<b>la</b>");
    expect(no.html).not.toContain("/kit");
    expect(no.text).toContain("Falta <b>la</b> licencia");
  });

  it("versión nueva con novedades y cómo dejar de recibirlo", async () => {
    const e = await newVersionEmail({
      title: "Panel",
      slug: "panel",
      version: "2.0.0",
      changelog: "Modo oscuro",
      siteUrl: site,
      locale: "es" as const,
    });
    expect(e.subject).toBe("Versión nueva de Panel (2.0.0)");
    expect(e.text).toContain("Modo oscuro");
    expect(e.text).toContain("Dejar de avisarme");
  });

  it("resumen semanal con importes por moneda y enlace para desactivarlo", async () => {
    const e = await weeklySummaryEmail({
      name: "Ana",
      sales: 2,
      net: [{ currency: "EUR", cents: 726 }],
      reviews: 1,
      siteUrl: site,
      locale: "es" as const,
    });
    expect(e.text).toMatch(/7,26\s€/);
    expect(e.html).toContain(`href="${site}/dashboard#avisos"`);
  });

  it("caso de soporte: solo el número y el enlace, nunca el contenido", async () => {
    const e = await ticketEmail({
      number: 42,
      kind: "reply",
      ticketId: "t-1",
      siteUrl: site,
      locale: "es" as const,
    });
    expect(e.subject).toBe("Respuesta en tu caso #42");
    expect(e.html).toContain(`href="${site}/account/tickets/t-1"`);
    const anon = await ticketEmail({
      number: 7,
      kind: "opened",
      ticketId: null,
      siteUrl: site,
      locale: "es" as const,
    });
    expect(anon.html).not.toContain("/account/tickets");
    expect(anon.text).toContain("Guarda este número");
  });

  it("denuncia: acuse, decisión con recurso y aviso al creador sin denunciante", async () => {
    const common = {
      reportId: "rep-1",
      number: 12,
      artifactTitle: "Panel de gastos",
      reason: "copyright",
      decision: "La plantilla copia la obra original.",
      suspended: true,
      siteUrl: site,
      locale: "es" as const,
    };
    const ack = await reportEmail({
      ...common,
      kind: "received",
      outcome: null,
      decision: null,
    });
    expect(ack.subject).toBe("Hemos recibido tu denuncia #12");
    expect(ack.text).toContain("Derechos de autor");
    const decided = await reportEmail({
      ...common,
      kind: "decided",
      outcome: "resolved",
    });
    expect(decided.subject).toBe("Decisión sobre tu denuncia #12");
    expect(decided.text).toContain("La plantilla copia la obra original.");
    // A quien denunció y se le dio la razón no se le ofrece recurso.
    expect(decided.html).not.toContain("/recurso/");
    const creator = await reportEmail({
      ...common,
      kind: "creator",
      outcome: "resolved",
    });
    expect(creator.text).toContain("Lo hemos suspendido");
    expect(creator.html).toContain(`href="${site}/legal/contenido-prohibido"`);
    expect(creator.text).not.toMatch(/@|denunciante/);
    // Recurso con enlace propio (MOD-05).
    expect(creator.html).toContain(`href="${site}/recurso/rep-1"`);
    const dismissed = await reportEmail({
      ...common,
      kind: "decided",
      outcome: "dismissed",
      suspended: false,
    });
    expect(dismissed.html).toContain(`href="${site}/recurso/rep-1"`);
    expect(dismissed.text).toContain("seis meses");
    expect(dismissed.html).toContain(`href="${site}/help"`);
  });

  it("recurso: acuse con plazo y decisión motivada", async () => {
    const base = {
      reportId: "rep-1",
      number: 12,
      artifactTitle: "Panel",
      siteUrl: site,
      locale: "es" as const,
    };
    const ack = await appealEmail({
      ...base,
      kind: "received",
      overturned: false,
      decision: null,
    });
    expect(ack.text).toContain("72 horas");
    const won = await appealEmail({
      ...base,
      kind: "decided",
      overturned: true,
      decision: "Documentado en la ficha.",
    });
    expect(won.text).toContain("te damos la razón");
    expect(won.text).toContain("Documentado en la ficha.");
  });

  it("aviso a compradores de un producto suspendido", async () => {
    const urgent = await suspendedBuyerEmail({
      artifactTitle: "Panel",
      reason: "malware",
      siteUrl: site,
      locale: "es" as const,
    });
    expect(urgent.text).toContain("dejar de usarlo");
    expect(urgent.html).toContain(`href="${site}/pedidos"`);
    const mild = await suspendedBuyerEmail({
      artifactTitle: "Panel",
      reason: "copyright",
      siteUrl: site,
      locale: "es" as const,
    });
    expect(mild.text).not.toContain("dejar de usarlo");
  });

  it("todos llevan el aviso sobre Anthropic", async () => {
    const e = await welcomeEmail({ name: "Ana", siteUrl: site, locale: "es" });
    expect(e.html).toContain("Claude es una marca de Anthropic");
  });
});

describe("parseNetByCurrency", () => {
  it("lee las monedas conocidas e ignora el resto", () => {
    expect(parseNetByCurrency({ EUR: 363, USD: 0, XXX: 5 })).toEqual([
      { currency: "EUR", cents: 363 },
    ]);
    expect(parseNetByCurrency(null)).toEqual([]);
    expect(parseNetByCurrency([1])).toEqual([]);
    expect(parseNetByCurrency({ USD: "120" })).toEqual([
      { currency: "USD", cents: 120 },
    ]);
  });
});

describe("sendEmailBatch", () => {
  it("envía en lotes de 100, un mensaje por persona", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    const to = Array.from({ length: 150 }, (_, i) => `u${i}@example.com`);
    const batches = await sendEmailBatch(
      { apiKey: "re_x", from: "hola@glivik.test" },
      to,
      { subject: "s", html: "h", text: "t" },
      { idempotencyKey: "version-1", fetchImpl },
    );
    expect(batches).toBe(2);
    const calls = fetchImpl.mock.calls as unknown as [string, RequestInit][];
    expect(calls[0][0]).toBe("https://api.resend.com/emails/batch");
    const first = JSON.parse(String(calls[0][1].body));
    expect(first).toHaveLength(100);
    expect(first[0]).toEqual({
      from: "hola@glivik.test",
      to: ["u0@example.com"],
      subject: "s",
      html: "h",
      text: "t",
    });
    expect(JSON.parse(String(calls[1][1].body))).toHaveLength(50);
    expect(calls[1][1].headers).toMatchObject({
      "Idempotency-Key": "version-1-1",
    });
  });

  it("sin destinatarios no llama a Resend", async () => {
    const fetchImpl = vi.fn();
    await sendEmailBatch(
      { apiKey: "re_x", from: "a@b.c" },
      [],
      { subject: "", html: "", text: "" },
      { fetchImpl },
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("sendEmail", () => {
  it("llama a Resend con la clave y la clave de idempotencia", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await sendEmail(
      { apiKey: "re_x", from: "hola@glivik.test" },
      "ana@example.com",
      { subject: "s", html: "h", text: "t" },
      {
        idempotencyKey: "compra-1",
        fetchImpl,
      },
    );
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers).toMatchObject({
      Authorization: "Bearer re_x",
      "Idempotency-Key": "compra-1",
    });
    expect(JSON.parse(String(init.body))).toEqual({
      from: "hola@glivik.test",
      to: ["ana@example.com"],
      subject: "s",
      html: "h",
      text: "t",
    });
  });

  it("falla si Resend rechaza el envío", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 422 }));
    await expect(
      sendEmail(
        { apiKey: "re_x", from: "a@b.c" },
        "x@y.z",
        { subject: "", html: "", text: "" },
        { fetchImpl },
      ),
    ).rejects.toThrow("422");
  });
});

describe("avisos de cambios de permisos (IAM-04)", () => {
  const site = "https://glivik.test";
  const granted = {
    kind: "granted" as const,
    role: "finance",
    actor: "ana",
    target: "luis",
    expiresAt: "2027-01-31T22:59:59Z",
  };

  it("a la persona afectada: qué rol, quién y hasta cuándo, sin enlace al admin", async () => {
    const mail = await securityAlertEmail({
      change: granted,
      to: "target",
      siteUrl: site,
      locale: "es",
    });
    expect(mail.subject).toBe("Tienes un rol nuevo en Glivik: finanzas");
    expect(mail.text).toContain("@ana te ha dado el rol de finanzas");
    expect(mail.text).toContain("Caduca el 31 de enero de 2027");
    expect(mail.html).not.toContain("/admin/usuarios");
  });

  it("a los administradores, con enlace al equipo y en su idioma", async () => {
    const mail = await securityAlertEmail({
      change: { ...granted, kind: "revoked", expiresAt: null },
      to: "admin",
      siteUrl: site,
      locale: "en",
    });
    expect(mail.subject).toBe("Permission change on Glivik");
    expect(mail.text).toContain("@ana has removed the finance role from @luis");
    expect(mail.html).toContain(`href="${site}/en/admin/usuarios"`);
  });

  it("cambio de la exigencia de verificación en dos pasos", async () => {
    const mail = await securityAlertEmail({
      change: { kind: "mfa", required: false, actor: "ana" },
      to: "admin",
      siteUrl: site,
      locale: "es",
    });
    expect(mail.text).toContain("ha dejado de exigir la verificación");
  });
});
