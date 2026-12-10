import { describe, expect, it } from "vitest";
import { buildJsonFeed, buildRss, escapeXml, feedLink } from "./feed";
import type { ArtifactSummary } from "./queries";

const SITE = "https://glivik.example";
const item: ArtifactSummary = {
  id: "a1",
  slug: "panel-de-gastos",
  title: "Panel de gastos <beta> & más",
  tagline: "Controla tus gastos",
  priceCents: 900,
  currency: "EUR",
  license: "personal",
  coverUrl: "https://cdn.example/portada.png",
  rating: 4.5,
  ratingCount: 2,
  salesCount: 3,
  publishedAt: "2026-12-01T10:00:00Z",
  categorySlug: "negocios",
  categoryName: "Negocio y finanzas",
  creatorUsername: "lucia",
  creatorName: "Lucía",
};

describe("feed de novedades", () => {
  it("los enlaces llevan UTM del feed", () => {
    const url = new URL(feedLink(SITE, "panel-de-gastos"));
    expect(url.pathname).toBe("/es/a/panel-de-gastos");
    expect(url.searchParams.get("utm_source")).toBe("feed");
    expect(url.searchParams.get("utm_medium")).toBe("social");
  });

  it("JSON Feed con los datos del artefacto", () => {
    const feed = buildJsonFeed([item], SITE);
    expect(feed.version).toBe("https://jsonfeed.org/version/1.1");
    expect(feed.items[0]).toMatchObject({
      id: "a1",
      title: item.title,
      image: item.coverUrl,
      _glivik: { price_cents: 900, category: "negocios" },
    });
  });

  it("RSS válido y con el texto escapado", () => {
    const xml = buildRss([item], SITE);
    expect(xml).toContain(
      "<title>Panel de gastos &lt;beta&gt; &amp; más</title>",
    );
    expect(xml).toContain("<pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate>");
    expect(xml).not.toContain("<beta>");
  });

  it("escapa los cinco caracteres especiales de XML", () => {
    expect(escapeXml(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;",
    );
  });
});
