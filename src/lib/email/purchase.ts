import { formatPrice, type Currency } from "@/lib/format";

export type PurchaseEmailData = {
  title: string;
  amountCents: number;
  currency: Currency;
  orderId: string;
  siteUrl: string;
};

export type Email = { subject: string; html: string; text: string };

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Correo «Gracias por tu compra». El título lo escribe el creador: se escapa. */
export function purchaseEmail(data: PurchaseEmailData): Email {
  const site = data.siteUrl.replace(/\/$/, "");
  const price = formatPrice(data.amountCents, data.currency);
  const library = `${site}/library`;
  const order = `${site}/pedidos/${data.orderId}`;
  const title = escapeHtml(data.title);
  return {
    subject: `Gracias por tu compra: ${data.title}`,
    text: [
      "¡Gracias por tu compra!",
      "",
      `${data.title} · ${price} (IVA incluido)`,
      "",
      `Descárgalo cuando quieras desde tu biblioteca: ${library}`,
      `Detalles del pedido: ${order}`,
      "",
      "Stripe te envía el recibo en un correo aparte.",
      "",
      "Arca no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.",
    ].join("\n"),
    html: `<!doctype html><html lang="es"><body style="margin:0;background:#f7f7f4;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
<div style="max-width:520px;margin:0 auto;padding:32px 24px">
<p style="font-size:20px;font-weight:bold;margin:0 0 24px">arca</p>
<h1 style="font-size:24px;margin:0 0 16px">¡Gracias por tu compra!</h1>
<p style="font-size:16px;margin:0 0 8px"><strong>${title}</strong></p>
<p style="font-size:14px;color:#555;margin:0 0 24px">${escapeHtml(price)} (IVA incluido)</p>
<p style="margin:0 0 24px"><a href="${library}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:15px">Ir a mi biblioteca</a></p>
<p style="font-size:14px;color:#555;margin:0 0 8px">Detalles del pedido: <a href="${order}" style="color:#0f5f55">${order}</a></p>
<p style="font-size:14px;color:#555;margin:0 0 32px">Stripe te envía el recibo en un correo aparte.</p>
<p style="font-size:12px;color:#888;margin:0">Arca no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.</p>
</div></body></html>`,
  };
}
