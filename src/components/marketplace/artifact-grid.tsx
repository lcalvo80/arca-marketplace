import { getLocale, getTranslations } from "next-intl/server";
import { getCategories, type ArtifactSummary } from "@/lib/catalog/queries";
import { categoryLabel } from "@/lib/i18n/category";
import { toLocale } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";
import { ArtifactCard, type ArtifactCardData } from "./artifact-card";

type Labels = {
  category: (slug: string | null, name: string | null) => string;
  coverAlt: (title: string) => string;
};

export function toCardData(
  a: ArtifactSummary,
  labels: Labels,
): ArtifactCardData {
  return {
    href: `/a/${a.slug}`,
    title: a.title,
    tagline: a.tagline,
    category: labels.category(a.categorySlug, a.categoryName),
    creatorName: a.creatorName,
    priceCents: a.priceCents,
    currency: a.currency,
    rating: a.ratingCount > 0 ? a.rating : undefined,
    ratingCount: a.ratingCount > 0 ? a.ratingCount : undefined,
    coverSrc: a.coverUrl,
    coverAlt: a.coverUrl ? labels.coverAlt(a.title) : undefined,
  };
}

/** Rejilla de tarjetas. Como lista para que los lectores de pantalla anuncien cuántas hay. */
export async function ArtifactGrid({
  items,
  className,
}: {
  items: ArtifactSummary[];
  className?: string;
}) {
  const [t, locale, categories] = await Promise.all([
    getTranslations("common"),
    getLocale(),
    getCategories(),
  ]);
  const labels: Labels = {
    category: (slug, name) =>
      categoryLabel(categories, toLocale(locale), slug, name) ??
      t("uncategorized"),
    coverAlt: (title) => t("coverOf", { title }),
  };
  return (
    <ul className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((a) => (
        <li key={a.id} className="flex">
          <ArtifactCard data={toCardData(a, labels)} className="w-full" />
        </li>
      ))}
    </ul>
  );
}
