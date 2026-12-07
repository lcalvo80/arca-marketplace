import type { Metadata } from "next";
import Link from "next/link";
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
import { FilterForm } from "./filter-form";
import { MobileFilters } from "./mobile-filters";

export const metadata: Metadata = {
  title: "Explorar artefactos",
  description:
    "Busca y filtra apps, dashboards, herramientas y plantillas hechas con IA. Gratis y de pago, con vista previa en vivo.",
  alternates: { canonical: "/explore" },
};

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
  const last = totalPages(total);
  const categoryName = categories.find(
    (c) => c.slug === filters.category,
  )?.name;

  return (
    <div className="grid gap-10 lg:grid-cols-[16rem_1fr]">
      <aside
        aria-label="Filtros"
        className="hidden lg:sticky lg:top-24 lg:block lg:self-start"
      >
        <FilterForm
          key={filtersToSearch(filters).toString()}
          filters={filters}
          categories={categories}
        />
      </aside>
      <section aria-labelledby="resultados-title" className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <MobileFilters
            key={`m-${filtersToSearch(filters).toString()}`}
            filters={filters}
            categories={categories}
            activeCount={activeFilterCount(filters)}
          />
          <h2
            id="resultados-title"
            className="text-muted-foreground text-sm"
            aria-live="polite"
          >
            {total === 1 ? "1 artefacto" : `${total} artefactos`}
            {filters.q ? ` para «${filters.q}»` : ""}
            {categoryName ? ` en ${categoryName}` : ""}
          </h2>
          {hasActiveFilters(filters) ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/explore">Quitar filtros</Link>
            </Button>
          ) : null}
        </div>

        {items.length === 0 ? (
          <EmptyState
            title="No hay artefactos con estos filtros"
            description="Prueba con otra palabra o quita algún filtro."
            action={
              <Button asChild variant="outline">
                <Link href="/explore">Ver todo el catálogo</Link>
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
                    aria-label={`Página ${p}`}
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
  searchParams: PageProps<"/explore">["searchParams"];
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

export default function ExplorePage({ searchParams }: PageProps<"/explore">) {
  return (
    <PageShell>
      <div className="mb-10 space-y-2">
        <h1 className="text-4xl font-semibold sm:text-5xl">Explorar</h1>
        <p className="text-muted-foreground max-w-2xl text-lg">
          Apps, dashboards, herramientas y plantillas hechas con IA. Todas con
          vista previa en vivo.
        </p>
      </div>
      <Suspense fallback={<ResultsSkeleton />}>
        <ExploreContent searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}
