import { describe, expect, it, vi } from "vitest";
import { readEmailConfig } from "./config";
import { purchaseEmail } from "./purchase";
import { sendEmail } from "./send";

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
        EMAIL_FROM: "Arca <hola@arca.test>",
      }),
    ).toEqual({
      apiKey: "re_x",
      from: "Arca <hola@arca.test>",
    });
  });
});

describe("purchaseEmail", () => {
  const email = purchaseEmail({
    title: 'Panel <script>alert("x")</script>',
    amountCents: 900,
    currency: "EUR",
    orderId: "pedido-1",
    siteUrl: "https://arca.test/",
  });

  it("enlaza a la biblioteca y al pedido", () => {
    expect(email.subject).toBe(
      'Gracias por tu compra: Panel <script>alert("x")</script>',
    );
    expect(email.text).toContain("https://arca.test/library");
    expect(email.text).toContain("https://arca.test/pedidos/pedido-1");
    expect(email.text).toMatch(/9\s€ \(IVA incluido\)/);
    expect(email.html).toContain('href="https://arca.test/library"');
  });

  it("escapa el título del creador en el HTML", () => {
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
  });

  it("lleva el aviso sobre Anthropic", () => {
    expect(email.text).toContain(
      "Arca no está afiliada ni respaldada por Anthropic",
    );
  });
});

describe("sendEmail", () => {
  it("llama a Resend con la clave y la clave de idempotencia", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await sendEmail(
      { apiKey: "re_x", from: "hola@arca.test" },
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
      from: "hola@arca.test",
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
