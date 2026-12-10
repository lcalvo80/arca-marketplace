import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";

export type LicenseData = {
  buyerName: string;
  buyerEmail: string | null;
  title: string;
  slug: string;
  creatorName: string;
  license: "personal" | "commercial";
  grantedAt: string;
  orderId: string | null;
  siteUrl: string;
};

export const LICENSE_TERMS: Record<
  LicenseData["license"],
  { name: string; terms: string[] }
> = {
  personal: {
    name: "Uso personal",
    terms: [
      "Puedes usar y adaptar el artefacto para ti, sin límite de tiempo.",
      "No puedes usarlo en trabajos para clientes ni en productos que vendas.",
      "No puedes revenderlo, compartirlo ni publicarlo, ni modificado ni tal cual.",
    ],
  },
  commercial: {
    name: "Uso comercial",
    terms: [
      "Puedes usar y adaptar el artefacto para ti, tu empresa y tus clientes, sin límite de tiempo.",
      "Puedes incluirlo en productos o servicios que vendas, siempre como parte de un trabajo mayor.",
      "No puedes revenderlo, compartirlo ni publicarlo por separado, ni modificado ni tal cual.",
    ],
  },
};

/**
 * Las fuentes estándar del PDF solo cubren el juego WinAnsi (español incluido).
 * Lo demás (emojis, otros alfabetos) se sustituye para que el PDF nunca falle.
 */
export function pdfSafe(
  text: string,
  font: Pick<PDFFont, "encodeText">,
): string {
  let out = "";
  for (const ch of text.normalize("NFC")) {
    try {
      font.encodeText(ch);
      out += ch;
    } catch {
      out += "?";
    }
  }
  return out;
}

function wrap(
  text: string,
  font: PDFFont,
  size: number,
  width: number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const longDate = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "long",
  timeZone: "Europe/Madrid",
});

/** Certificado de licencia en PDF (A4, una página). */
export async function licensePdf(data: LicenseData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const terms = LICENSE_TERMS[data.license];
  doc.setTitle(pdfSafe(`Licencia · ${data.title}`, regular));
  doc.setAuthor("Glivik");
  doc.setSubject(terms.name);
  doc.setCreationDate(new Date(data.grantedAt));

  const page = doc.addPage([595.28, 841.89]);
  const margin = 64;
  const width = page.getWidth() - margin * 2;
  const ink = rgb(0.1, 0.1, 0.1);
  const muted = rgb(0.42, 0.42, 0.42);
  let y = page.getHeight() - margin;

  const text = (
    value: string,
    opts: {
      size?: number;
      font?: PDFFont;
      color?: typeof ink;
      gap?: number;
    } = {},
  ) => {
    const size = opts.size ?? 11;
    const font = opts.font ?? regular;
    for (const line of wrap(pdfSafe(value, font), font, size, width)) {
      page.drawText(line, {
        x: margin,
        y,
        size,
        font,
        color: opts.color ?? ink,
      });
      y -= size * 1.45;
    }
    y -= opts.gap ?? 0;
  };

  text("glivik", { size: 20, font: bold, gap: 18 });
  text("Certificado de licencia", { size: 24, font: bold, gap: 14 });

  const rows: [string, string][] = [
    ["Artefacto", data.title],
    ["Creador", data.creatorName],
    [
      "Titular",
      data.buyerEmail
        ? `${data.buyerName} (${data.buyerEmail})`
        : data.buyerName,
    ],
    ["Tipo de licencia", terms.name],
    ["Fecha", longDate.format(new Date(data.grantedAt))],
    ["Pedido", data.orderId ?? "Conseguido gratis"],
    ["Enlace", `${data.siteUrl.replace(/\/$/, "")}/a/${data.slug}`],
  ];
  for (const [label, value] of rows) {
    text(label, { size: 9, color: muted });
    text(value, { size: 12, gap: 6 });
  }

  y -= 8;
  text("Qué permite", { size: 14, font: bold, gap: 4 });
  for (const t of terms.terms) text(`•  ${t}`, { gap: 2 });

  y -= 12;
  text(
    "Licencia intransferible: solo para el titular. El creador conserva la propiedad intelectual del artefacto. " +
      "Resumen orientativo: el texto completo está en los Términos de Glivik (borrador, pendiente de revisión legal).",
    { size: 9, color: muted, gap: 6 },
  );
  text(
    "Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.",
    {
      size: 9,
      color: muted,
    },
  );

  return doc.save();
}

/** Nombre del archivo: «licencia-<slug>.pdf». */
export function licenseFilename(slug: string): string {
  return `licencia-${slug}.pdf`;
}
