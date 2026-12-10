import { formatPrice } from "@/lib/format";
import type { ArtifactSummary } from "./queries";

/*
 * Feed de novedades (Anexo B.6): JSON Feed 1.1 y RSS 2.0 con los últimos
 * artefactos publicados, para herramientas que preparan publicaciones en redes.
 * Los enlaces llevan UTM para medir lo que llega por esa vía. Es una fuente,
 * no un robot: cada publicación la revisa una persona antes de salir.
 */

export const FEED_CAMPAIGN = "nuevos-artefactos";

export function feedLink(siteUrl: string, slug: string): string {
  const u = new URL(`/es/a/${slug}`, siteUrl);
  u.searchParams.set("utm_source", "feed");
  u.searchParams.set("utm_medium", "social");
  u.searchParams.set("utm_campaign", FEED_CAMPAIGN);
  return u.toString();
}

function summary(a: ArtifactSummary): string {
  const price = formatPrice(a.priceCents, a.currency);
  return `${a.tagline} · ${price} · de ${a.creatorName}`;
}

export function buildJsonFeed(items: ArtifactSummary[], siteUrl: string) {
  return {
    version: "https://jsonfeed.org/version/1.1",
    title: "Glivik · Nuevos artefactos",
    home_page_url: new URL("/es/explore?sort=new", siteUrl).toString(),
    feed_url: new URL("/api/feed/new-artifacts.json", siteUrl).toString(),
    language: "es",
    items: items.map((a) => ({
      id: a.id,
      url: feedLink(siteUrl, a.slug),
      title: a.title,
      summary: summary(a),
      content_text: summary(a),
      image: a.coverUrl,
      date_published: a.publishedAt ?? undefined,
      authors: [
        {
          name: a.creatorName,
          url: new URL(`/es/c/${a.creatorUsername}`, siteUrl).toString(),
        },
      ],
      tags: a.categoryName ? [a.categoryName] : [],
      _glivik: {
        slug: a.slug,
        price_cents: a.priceCents,
        currency: a.currency,
        license: a.license,
        category: a.categorySlug,
        og_image: new URL(
          `/es/a/${a.slug}/opengraph-image`,
          siteUrl,
        ).toString(),
      },
    })),
  };
}

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => XML_ESCAPES[c] ?? c);
}

export function buildRss(items: ArtifactSummary[], siteUrl: string): string {
  const home = new URL("/es/explore?sort=new", siteUrl).toString();
  const self = new URL("/api/feed/rss.xml", siteUrl).toString();
  const entries = items
    .map((a) => {
      const link = feedLink(siteUrl, a.slug);
      const date = a.publishedAt
        ? `\n      <pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>`
        : "";
      const category = a.categoryName
        ? `\n      <category>${escapeXml(a.categoryName)}</category>`
        : "";
      return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">${a.id}</guid>
      <description>${escapeXml(summary(a))}</description>${date}${category}
    </item>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Glivik · Nuevos artefactos</title>
    <link>${escapeXml(home)}</link>
    <description>Los últimos artefactos de IA publicados en Glivik.</description>
    <language>es</language>
    <atom:link href="${escapeXml(self)}" rel="self" type="application/rss+xml"/>
${entries}
  </channel>
</rss>
`;
}
