import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  licenseFilename,
  licensePdf,
  pdfSafe,
  type LicenseData,
} from "./license-pdf";

const data: LicenseData = {
  buyerName: "Ana Núñez",
  buyerEmail: "ana@example.com",
  title: "Panel de gastos ¿mensual? 🚀",
  slug: "panel-de-gastos",
  creatorName: "Marco",
  license: "commercial",
  grantedAt: "2026-12-07T10:00:00Z",
  orderId: "11111111-1111-4111-8111-111111111111",
  siteUrl: "https://glivik.test/",
};

describe("licensePdf", () => {
  it("genera un PDF de una página con título y autor", async () => {
    const bytes = await licensePdf(data);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toBe("Licencia · Panel de gastos ¿mensual? ?");
    expect(doc.getAuthor()).toBe("Glivik");
    expect(doc.getSubject()).toBe("Uso comercial");
  });

  it("funciona con lo conseguido gratis y sin email", async () => {
    const bytes = await licensePdf({
      ...data,
      orderId: null,
      buyerEmail: null,
      license: "personal",
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getSubject()).toBe("Uso personal");
  });
});

describe("pdfSafe", () => {
  it("conserva el español y sustituye lo que la fuente no puede escribir", async () => {
    const font = await (
      await PDFDocument.create()
    ).embedFont(StandardFonts.Helvetica);
    expect(pdfSafe("¡Año, pingüino «ñandú»!", font)).toBe(
      "¡Año, pingüino «ñandú»!",
    );
    expect(pdfSafe("Hola 🚀 世界", font)).toBe("Hola ? ??");
  });
});

it("licenseFilename", () => {
  expect(licenseFilename("panel")).toBe("licencia-panel.pdf");
});
