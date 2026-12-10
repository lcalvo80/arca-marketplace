import type { ArtifactDetail, CreatorProfile } from "@/lib/catalog/queries";

/** Datos estructurados (schema.org) para que los buscadores entiendan las páginas. */

type Thing = Record<string, unknown>;

/** Une la base (que puede llevar idioma: `https://glivik.app/en`) con una ruta interna. */
function abs(base: string, path: string): string {
  return new URL(`${base.replace(/\/$/, "")}${path}`).toString();
}

/** Céntimos a «12.50»: schema.org pide el precio con punto decimal. */
export function centsToPrice(cents: number): string {
  return (Math.max(0, Math.trunc(cents)) / 100).toFixed(2);
}

export function personJsonLd(
  base: string,
  creator: Pick<CreatorProfile, "username" | "name" | "avatarUrl" | "bio"> &
    Partial<Pick<CreatorProfile, "website" | "socialLinks">>,
): Thing {
  const sameAs = [
    creator.website,
    ...Object.values(creator.socialLinks ?? {}),
  ].filter((u): u is string => typeof u === "string" && /^https?:\/\//.test(u));
  return {
    "@type": "Person",
    name: creator.name,
    alternateName: `@${creator.username}`,
    url: abs(base, `/c/${creator.username}`),
    ...(creator.avatarUrl ? { image: creator.avatarUrl } : {}),
    ...(creator.bio ? { description: creator.bio } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function productJsonLd(base: string, a: ArtifactDetail): Thing {
  const url = abs(base, `/a/${a.slug}`);
  const images = [
    a.coverUrl,
    ...a.media.filter((m) => m.type === "image").map((m) => m.url),
  ].filter((u): u is string => Boolean(u));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: a.title,
    description: a.tagline,
    url,
    sku: a.id,
    ...(images.length ? { image: images } : {}),
    ...(a.categoryName ? { category: a.categoryName } : {}),
    brand: { "@type": "Brand", name: a.creatorName },
    offers: {
      "@type": "Offer",
      url,
      price: centsToPrice(a.priceCents),
      priceCurrency: a.currency.toUpperCase(),
      availability: "https://schema.org/InStock",
      seller: personJsonLd(base, a.creator),
    },
    ...(a.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: a.rating.toFixed(1),
            ratingCount: a.ratingCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
}

export function profileJsonLd(base: string, c: CreatorProfile): Thing {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: abs(base, `/c/${c.username}`),
    ...(c.creatorSince ? { dateCreated: c.creatorSince } : {}),
    mainEntity: personJsonLd(base, c),
  };
}

/**
 * Serializa para un <script type="application/ld+json">. Escapa «<» (y los
 * separadores de línea) para que un texto del creador no pueda cerrar el script.
 */
/** Preguntas frecuentes del centro de ayuda (SUP-02), para buscadores y asistentes. */
export function faqJsonLd(
  items: { question: string; answer: string }[],
): Thing {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.question,
      acceptedAnswer: { "@type": "Answer", text: i.answer },
    })),
  };
}

export function serializeJsonLd(data: Thing): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
