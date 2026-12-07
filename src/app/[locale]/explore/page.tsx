import { toLocale } from "@/lib/i18n/locale";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { ArtifactGrid } from "@/components/marketplace/artifact-grid";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import {
  exploreHref,
  filtersToSearch,
  hasActiveFilters,
  parseFilters,
  totalPages,
  type CatalogFilters,
} from "@/lib/catalog/filters";
import { getCategories, searchCatalog } from "@/lib/catalog/queries";
import { categoryLabel } from "@/lib/i18n/category";
import { localizedAlternates } from "@/lib/i18n/metadata";
import { siteConfig } from "@/config/site";
import { FilterForm } from "./filter-form";
import { MobileFilters } from "./mobile-filters";

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/[locale]/explore">): Promise<Metadata> {
  const { locale } = await params;
  const lang = toLocale(locale);
  const t = await getTranslations({ locale: lang, namespace: "explore" });
  const base: Metadata = {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localizedAlternates(locale, "/explore"),
  };
  // Al compartir Explorar filtrado por una categoría, sale su propia imagen.
  const { category } = parseFilters(await searchParams);
  if (!category) return base;
  const categories = await getCategories();
  if (!categories.some((c) => c.slug === category)) return base;
  const name = categoryLabel(categories, lang, category, category) ?? category;
  const image = `/api/og/categoria/${category}?lang=${lang}`;
  return {
    ...base,
    title: `${name} · ${t("metaTitle")}`,
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title: name,
      url: `/explore?category=${category}`,
      images: [{ url: image, width: 1200, height: 630, alt: name }],
    },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

function activeFilterCount(f: CatalogFilters): number {
  return [
    f.q !== "",
    f.category !== null,
    f.price !== "all",
    f.minRating !== null,
    f.license !== null,
  ].filter(Boolean).length;
}

function pageWindow(current: number, last: number): number[] {
  const start = Math.max(1, Math.min(current - 2, last - 4));
  return Array.from({ length: Math.min(5, last) }, (_, i) => start + i);
}

async function Results({ filters }: { filters: CatalogFilters }) {
  const [{ items, total }, categories] = await Promise.all([
    searchCatalog(filters),
    getCategories(),
  ]);
  const t = await getTranslations("explore");
  const locale = toLocale(await getLocale());
  const localized = categories.map((c) => ({
    ...c,
    name: categoryLabel(categories, locale, c.slug, c.name) ?? c.name,
  }));
  const last = totalPages(total);
  const categoryName = localized.find((c) => c.slug === filters.category)?.name;

  return (
    <div className="grid gap-10 lg:grid-cols-[16rem_1fr]">
      <aside
        aria-label={t("filters")}
        className="hidden lg:sticky lg:top-24 lg:block lg:self-start"
      >
        <FilterForm
          key={filtersToSearch(filters).toString()}
          filters={filters}
          categories={localized}
        />
      </aside>
      <section aria-labelledby="resultados-title" className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <MobileFilters
            key={`m-${filtersToSearch(filters).toString()}`}
            filters={filters}
            categories={localized}
            activeCount={activeFilterCount(filters)}
          />
          <h2
            id="resultados-title"
            className="text-muted-foreground text-sm"
            aria-live="polite"
          >
            {t("results", { count: total })}
            {filters.q ? t("forQuery", { q: filters.q }) : ""}
            {categoryName ? t("inCategory", { category: categoryName }) : ""}
          </h2>
          {hasActiveFilters(filters) ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/explore">{t("clear")}</Link>
            </Button>
          ) : null}
        </div>

        {items.length === 0 ? (
          <EmptyState
            title={t("emptyTitle")}
            description={t("emptyText")}
            action={
              <Button asChild variant="outline">
                <Link href="/explore">{t("seeAll")}</Link>
              </Button>
            }
          />
        ) : (
          <ArtifactGrid
            items={items}
            className="lg:grid-cols-2 xl:grid-cols-3"
          />
        )}

        {last > 1 ? (
          <Pagination>
            <PaginationContent>
              {pageWindow(filters.page, last).map((p) => (
                <PaginationItem key={p}>
                  <PaginationLink
                    href={exploreHref({ ...filters, page: p })}
                    isActive={p === filters.page}
                    aria-label={t("page", { page: p })}
                  >
                    {p}
                  </PaginationLink>
                </PaginationItem>
              ))}
            </PaginationContent>
          </Pagination>
        ) : null}
      </section>
    </div>
  );
}

async function ExploreContent({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/explore">["searchParams"];
}) {
  const filters = parseFilters(await searchParams);
  return <Results filters={filters} />;
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[16rem_1fr]" aria-hidden>
      <Skeleton className="h-96 rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-72 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export default async function ExplorePage({
  searchParams,
}: PageProps<"/[locale]/explore">) {
  const t = await getTranslations("explore");
  return (
    <PageShell>
      <div className="mb-10 space-y-2">
        <h1 className="text-4xl font-semibold sm:text-5xl">{t("title")}</h1>
        <p className="text-muted-foreground max-w-2xl text-lg">{t("lead")}</p>
      </div>
      <Suspense fallback={<ResultsSkeleton />}>
        <ExploreContent searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}
