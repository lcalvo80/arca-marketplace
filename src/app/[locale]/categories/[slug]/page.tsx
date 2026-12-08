import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { ArtifactGrid } from "@/components/marketplace/artifact-grid";
import { CategoryIcon } from "@/components/marketplace/category-icon";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import {
  DEFAULT_FILTERS,
  exploreHref,
  LEGACY_CATEGORIES,
} from "@/lib/catalog/filters";
import { getCategories, searchCatalog } from "@/lib/catalog/queries";
import { categoryLabel } from "@/lib/i18n/category";
import { toLocale, withLocale } from "@/lib/i18n/locale";
import { localizedAlternates } from "@/lib/i18n/metadata";

type Props = PageProps<"/[locale]/categories/[slug]">;

async function findCategory(slug: string) {
  const categories = await getCategories();
  return { categories, category: categories.find((c) => c.slug === slug) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  const { categories, category } = await findCategory(slug);
  if (!category) return { robots: { index: false } };
  const t = await getTranslations({ locale, namespace: "categoriesPage" });
  const name = categoryLabel(categories, locale, slug, category.name) ?? slug;
  const image = `/api/og/categoria/${slug}?lang=${locale}`;
  return {
    title: name,
    description: t("categoryMetaDescription", { category: name }),
    alternates: localizedAlternates(raw, `/categories/${slug}`),
    openGraph: { images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

/** Página propia de cada categoría (CAT-01/CAT-02): primeras herramientas y acceso a los filtros. */
async function CategoryContent({ params }: Pick<Props, "params">) {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  // Categorías retiradas con la V2.0: la URL antigua lleva a la nueva.
  const renamed = LEGACY_CATEGORIES[slug];
  if (renamed) permanentRedirect(withLocale(locale, `/categories/${renamed}`));
  const { categories, category } = await findCategory(slug);
  if (!category) notFound();
  const [t, { items, total }] = await Promise.all([
    getTranslations("categoriesPage"),
    searchCatalog({ ...DEFAULT_FILTERS, category: slug }),
  ]);
  const name = categoryLabel(categories, locale, slug, category.name) ?? slug;

  return (
    <>
      <nav aria-label={t("all")} className="text-muted-foreground mb-6 text-sm">
        <Link
          href="/categories"
          className="hover:text-foreground underline-offset-4 hover:underline"
        >
          {t("all")}
        </Link>
      </nav>
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <h1 className="flex items-center gap-3 text-4xl font-semibold sm:text-5xl">
            <CategoryIcon name={category.icon} className="text-link size-9" />
            {name}
          </h1>
          <p className="text-muted-foreground text-lg">
            {t("categoryLead", { category: name })}{" "}
            <span className="whitespace-nowrap">
              · {t("count", { count: total })}
            </span>
          </p>
        </div>
        {total > 0 ? (
          <Button asChild variant="outline">
            <Link href={exploreHref({ category: slug })}>{t("filter")}</Link>
          </Button>
        ) : null}
      </header>
      {items.length > 0 ? (
        <ArtifactGrid items={items} />
      ) : (
        <EmptyState
          title={t("emptyCategory")}
          action={
            <Button asChild>
              <Link href="/explore">{t("seeAll")}</Link>
            </Button>
          }
        />
      )}
    </>
  );
}

export default function CategoryPage({ params }: Props) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <CategoryContent params={params} />
      </Suspense>
    </PageShell>
  );
}
