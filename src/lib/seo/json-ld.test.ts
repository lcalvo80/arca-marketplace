import { describe, expect, it } from "vitest";
import type { ArtifactDetail, CreatorProfile } from "@/lib/catalog/queries";
import {
  faqJsonLd,
  centsToPrice,
  personJsonLd,
  productJsonLd,
  profileJsonLd,
  serializeJsonLd,
} from "./json-ld";

const BASE = "https://glivik.example";

const creator = {
  username: "ana_demo",
  name: "Ana",
  bio: null,
  isFounding: true,
  artifactCount: 2,
};

const artifact: ArtifactDetail = {
  id: "00000000-0000-0000-0000-000000000001",
  slug: "panel-de-ventas",
  title: "Panel de ventas",
  tagline: "Gráficos a partir de un CSV.",
  priceCents: 1250,
  currency: "EUR",
  license: "personal",
  coverUrl: "https://x.supabase.co/cover.png",
  rating: 4.25,
  ratingCount: 8,
  salesCount: 3,
  publishedAt: "2026-12-01T00:00:00Z",
  categorySlug: "utilidades",
  categoryName: "Datos y gráficos",
  creatorUsername: "ana_demo",
  creatorName: "Ana",
  descriptionMd: "",
  requirementsMd: "",
  tags: [],
  claudeShareUrl: null,
  updatedAt: "2026-12-02T00:00:00Z",
  creator,
  media: [
    { id: "m", type: "image", url: "https://x.supabase.co/1.png", alt: "" },
  ],
  versions: [],
  compatibility: [],
};

describe("centsToPrice", () => {
  it("convierte céntimos con dos decimales y punto", () => {
    expect(centsToPrice(1250)).toBe("12.50");
    expect(centsToPrice(0)).toBe("0.00");
    expect(centsToPrice(-5)).toBe("0.00");
  });
});

describe("productJsonLd", () => {
  it("incluye producto, oferta, valoración y vendedor", () => {
    const ld = productJsonLd(BASE, artifact);
    expect(ld).toMatchObject({
      "@type": "Product",
      name: "Panel de ventas",
      url: `${BASE}/a/panel-de-ventas`,
      image: ["https://x.supabase.co/cover.png", "https://x.supabase.co/1.png"],
      offers: {
        "@type": "Offer",
        price: "12.50",
        priceCurrency: "EUR",
        seller: { "@type": "Person", url: `${BASE}/c/ana_demo` },
      },
      aggregateRating: { ratingValue: "4.3", ratingCount: 8 },
    });
  });

  it("sin reseñas no declara valoración", () => {
    const ld = productJsonLd(BASE, { ...artifact, ratingCount: 0 });
    expect(ld).not.toHaveProperty("aggregateRating");
  });
});

describe("personJsonLd y profileJsonLd", () => {
  it("solo enlaza perfiles con http(s)", () => {
    const ld = personJsonLd(BASE, {
      ...creator,
      website: "https://ana.example",
      socialLinks: {
        x: "javascript:alert(1)",
        github: "https://github.com/ana",
      },
    });
    expect(ld.sameAs).toEqual([
      "https://ana.example",
      "https://github.com/ana",
    ]);
  });

  it("envuelve a la persona en un ProfilePage", () => {
    const profile: CreatorProfile = {
      ...creator,
      website: null,
      socialLinks: {},
      creatorSince: "2026-11-01",
      artifacts: [],
    };
    expect(profileJsonLd(BASE, profile)).toMatchObject({
      "@type": "ProfilePage",
      dateCreated: "2026-11-01",
      mainEntity: { "@type": "Person", name: "Ana" },
    });
  });
});

describe("faqJsonLd", () => {
  it("convierte preguntas y respuestas en FAQPage", () => {
    const data = faqJsonLd([
      { question: "¿Qué recibo?", answer: "Un paquete." },
    ]);
    expect(data["@type"]).toBe("FAQPage");
    expect(data.mainEntity).toEqual([
      {
        "@type": "Question",
        name: "¿Qué recibo?",
        acceptedAnswer: { "@type": "Answer", text: "Un paquete." },
      },
    ]);
  });
});

describe("serializeJsonLd", () => {
  it("no permite cerrar la etiqueta script", () => {
    const out = serializeJsonLd({
      name: "</script><script>alert(1)</script>\u2028",
    });
    expect(out).not.toContain("<");
    expect(out).not.toContain("\u2028");
    expect(JSON.parse(out)).toEqual({
      name: "</script><script>alert(1)</script>\u2028",
    });
  });
});
