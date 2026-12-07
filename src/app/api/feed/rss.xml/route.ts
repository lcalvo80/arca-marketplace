import { siteConfig } from "@/config/site";
import { buildRss } from "@/lib/catalog/feed";
import { getLatestArtifacts } from "@/lib/catalog/queries";

// Feed de novedades en RSS 2.0. Se cachea unos minutos (getLatestArtifacts).
export async function GET() {
  const xml = buildRss(await getLatestArtifacts(), siteConfig.url);
  return new Response(xml, {
    headers: { "content-type": "application/rss+xml; charset=utf-8" },
  });
}
