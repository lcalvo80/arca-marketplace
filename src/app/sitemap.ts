import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getCategories, getSitemapEntries } from "@/lib/catalog/queries";
import { localizedEntries } from "@/lib/i18n/sitemap";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = (
    path: string,
    extra: Parameters<typeof localizedEntries>[2],
  ) => localizedEntries(siteConfig.url, path, extra);
  const [{ artifacts, creators }, categories] = await Promise.all([
    getSitemapEntries(),
    getCategories(),
  ]);
  return [
    ...entries("/", { changeFrequency: "daily", priority: 1 }),
    ...entries("/explore", { changeFrequency: "daily", priority: 0.9 }),
    ...entries("/categories", { changeFrequency: "weekly", priority: 0.7 }),
    ...categories.flatMap((c) =>
      entries(`/categories/${c.slug}`, {
        changeFrequency: "daily",
        priority: 0.7,
      }),
    ),
    ...artifacts.flatMap((a) =>
      entries(`/a/${a.slug}`, {
        lastModified: a.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      }),
    ),
    ...creators.flatMap((username) =>
      entries(`/c/${username}`, { changeFrequency: "weekly", priority: 0.6 }),
    ),
    ...entries("/how-it-works", { changeFrequency: "monthly", priority: 0.5 }),
    ...entries("/help", { changeFrequency: "monthly", priority: 0.5 }),
    ...entries("/creators", { changeFrequency: "monthly", priority: 0.6 }),
    ...entries("/waitlist", { changeFrequency: "monthly", priority: 0.4 }),
    ...entries("/press", { changeFrequency: "monthly", priority: 0.3 }),
  ];
}
