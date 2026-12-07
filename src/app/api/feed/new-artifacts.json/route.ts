import { siteConfig } from "@/config/site";
import { buildJsonFeed } from "@/lib/catalog/feed";
import { getLatestArtifacts } from "@/lib/catalog/queries";

// Feed de novedades en JSON Feed 1.1. Se cachea unos minutos (getLatestArtifacts).
export async function GET() {
  const feed = buildJsonFeed(await getLatestArtifacts(), siteConfig.url);
  return Response.json(feed, {
    headers: { "content-type": "application/feed+json; charset=utf-8" },
  });
}
