import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { CategoryIcon } from "@/components/marketplace/category-icon";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Link } from "@/i18n/navigation";
import { getCategories } from "@/lib/catalog/queries";
import { categoryLabel } from "@/lib/i18n/category";
import { toLocale } from "@/lib/i18n/locale";
import { localizedAlternates } from "@/lib/i18n/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/categories">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "categoriesPage",
  });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localizedAlternates(locale, "/categories"),
  };
}

/** Las categorías de PRO-04, con su icono, enlazadas a su página (CAT-01). */
async function CategoryList({
  params,
}: {
  params: PageProps<"/[locale]/categories">["params"];
}) {
  const locale = toLocale((await params).locale);
  const [categories, t] = await Promise.all([
    getCategories(),
    getTranslations("categoriesPage"),
  ]);
  if (categories.length === 0) {
    return <EmptyState title={t("empty")} />;
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((c) => (
        <li key={c.slug}>
          <Link
            href={`/categories/${c.slug}`}
            className="bg-card hover:border-foreground/30 shadow-soft flex min-h-20 items-center gap-4 rounded-2xl border p-5 transition-colors"
          >
            <CategoryIcon name={c.icon} className="text-link size-7" />
            <span className="text-lg font-medium">
              {categoryLabel(categories, locale, c.slug, c.name)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function CategoriesPage({
  params,
}: PageProps<"/[locale]/categories">) {
  const t = await getTranslations("categoriesPage");
  return (
    <PageShell>
      <header className="mb-10 space-y-3">
        <h1 className="text-4xl font-semibold sm:text-5xl">{t("title")}</h1>
        <p className="text-muted-foreground text-lg">{t("lead")}</p>
      </header>
      <Suspense fallback={<PageSkeleton />}>
        <CategoryList params={params} />
      </Suspense>
    </PageShell>
  );
}
