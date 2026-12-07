import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getCategories, getSitemapEntries } from "@/lib/catalog/queries";
import { exploreHref } from "@/lib/catalog/filters";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => new URL(path, siteConfig.url).toString();
  const [{ artifacts, creators }, categories] = await Promise.all([
    getSitemapEntries(),
    getCategories(),
  ]);
  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    { url: url("/explore"), changeFrequency: "daily", priority: 0.9 },
    ...categories.map((c) => ({
      url: url(exploreHref({ category: c.slug })),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...artifacts.map((a) => ({
      url: url(`/a/${a.slug}`),
      lastModified: a.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...creators.map((username) => ({
      url: url(`/c/${username}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    { url: url("/creators"), changeFrequency: "monthly", priority: 0.6 },
    { url: url("/waitlist"), changeFrequency: "monthly", priority: 0.4 },
    { url: url("/press"), changeFrequency: "monthly", priority: 0.3 },
  ];
}
