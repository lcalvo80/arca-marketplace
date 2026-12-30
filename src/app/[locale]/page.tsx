import {
  ArrowRightIcon,
  DownloadIcon,
  EyeIcon,
  RefreshCwIcon,
  SearchIcon,
  ShoppingBagIcon,
  SparklesIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { HeroBlocks } from "@/components/brand/hero-blocks";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ArtifactGrid } from "@/components/marketplace/artifact-grid";
import { CategoryIcon } from "@/components/marketplace/category-icon";
import { CreatorCard } from "@/components/marketplace/creator-card";
import { EmptyState } from "@/components/marketplace/empty-state";
import { SectionHeader } from "@/components/marketplace/section-header";
import { WaitlistForm } from "@/components/marketplace/waitlist-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { exploreHref } from "@/lib/catalog/filters";
import { categoryLabel } from "@/lib/i18n/category";
import { toLocale, withLocale } from "@/lib/i18n/locale";
import { localizedAlternates } from "@/lib/i18n/metadata";
import {
  getCategories,
  getFeaturedCreators,
  getHomeSections,
  type ArtifactSummary,
} from "@/lib/catalog/queries";

const steps = [
  { icon: EyeIcon, title: "step1Title", text: "step1Text" },
  { icon: DownloadIcon, title: "step2Title", text: "step2Text" },
  { icon: RefreshCwIcon, title: "step3Title", text: "step3Text" },
] as const;

function ArtifactSection({
  id,
  title,
  description,
  href,
  items,
}: {
  id: string;
  title: string;
  description: string;
  href: string;
  items: ArtifactSummary[];
}) {
  if (items.length === 0) return null;
  return (
    <section
      aria-labelledby={id}
      className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6"
    >
      <SectionHeader
        id={id}
        title={title}
        description={description}
        href={href}
      />
      <ArtifactGrid items={items} />
    </section>
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: localizedAlternates(locale, "/") };
}

export default async function Home() {
  const locale = toLocale(await getLocale());
  const t = await getTranslations("home");
  const site = await getTranslations("site");
  const [sections, categories, creators] = await Promise.all([
    getHomeSections(),
    getCategories(),
    getFeaturedCreators(),
  ]);
  const catalogEmpty =
    sections.latest.length === 0 && sections.featured.length === 0;

  return (
    <>
      <SiteHeader />
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        <section className="bg-hero-grain relative overflow-hidden border-b">
          <HeroBlocks />
          <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-20 sm:px-6 sm:py-28">
            <Badge variant="outline" className="h-7 px-3">
              <Logo variant="symbol" className="size-3.5" title="" animated />{" "}
              {t("earlyAccess")}
            </Badge>
            <h1 className="max-w-4xl text-5xl leading-[1.02] font-semibold sm:text-7xl">
              {site("tagline")}
            </h1>
            <p className="text-muted-foreground max-w-xl text-lg sm:text-xl">
              {t("lead")}
            </p>
            <Form
              action={withLocale(locale, "/explore")}
              role="search"
              className="flex w-full max-w-xl flex-col gap-3 sm:flex-row"
            >
              <label htmlFor="hero-search" className="sr-only">
                {t("searchLabel")}
              </label>
              <Input
                id="hero-search"
                name="q"
                type="search"
                placeholder={t("searchPlaceholder")}
                className="bg-background h-12 text-base sm:flex-1"
              />
              <Button type="submit" size="lg">
                <SearchIcon strokeWidth={1.5} aria-hidden />
                {t("search")}
              </Button>
            </Form>
            <nav
              aria-label={t("entriesLabel")}
              className="grid w-full max-w-3xl gap-3 sm:grid-cols-2"
            >
              {(
                [
                  ["/explore", "buyerTitle", "buyerText", ShoppingBagIcon],
                  ["/creators", "creatorTitle", "creatorText", SparklesIcon],
                ] as const
              ).map(([href, title, text, Icon]) => (
                <Link
                  key={href}
                  href={href}
                  className="bg-background/70 hover:border-ring group flex min-h-11 items-start gap-3 rounded-2xl border p-4 transition-colors"
                >
                  <Icon
                    className="mt-0.5 size-5 shrink-0"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  <span className="space-y-0.5">
                    <span className="flex items-center gap-1 font-semibold">
                      {t(title)}
                      <ArrowRightIcon
                        className="size-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </span>
                    <span className="text-muted-foreground block text-sm">
                      {t(text)}
                    </span>
                  </span>
                </Link>
              ))}
            </nav>
          </div>
        </section>

        {categories.length > 0 ? (
          <section
            aria-labelledby="categorias-title"
            className="mx-auto w-full max-w-6xl px-4 pt-16 pb-4 sm:px-6"
          >
            <SectionHeader
              id="categorias-title"
              title={t("byCategory")}
              href="/explore"
              linkLabel={t("seeCatalog")}
            />
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={exploreHref({ category: c.slug })}
                    className="bg-card shadow-soft hover:shadow-lift ease-out-soft flex h-full min-h-24 flex-col justify-between gap-3 rounded-2xl border p-4 transition duration-300 motion-safe:hover:-translate-y-0.5"
                  >
                    <CategoryIcon name={c.icon} className="text-link size-6" />
                    <span className="font-medium">
                      {categoryLabel(categories, locale, c.slug, c.name)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {catalogEmpty ? (
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
            <EmptyState title={t("emptyTitle")} description={t("emptyText")} />
          </div>
        ) : null}

        <ArtifactSection
          id="destacados-title"
          title={t("featured")}
          description={t("featuredText")}
          href={exploreHref({ sort: "relevance" })}
          items={sections.featured}
        />
        <ArtifactSection
          id="nuevos-title"
          title={t("latest")}
          description={t("latestText")}
          href={exploreHref({ sort: "new" })}
          items={sections.latest}
        />
        <ArtifactSection
          id="mas-vendidos-title"
          title={t("bestSellers")}
          description={t("bestSellersText")}
          href={exploreHref({ sort: "popular" })}
          items={sections.bestSellers}
        />

        {creators.length > 0 ? (
          <section
            aria-labelledby="creadores-title"
            className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6"
          >
            <SectionHeader
              id="creadores-title"
              title={t("creators")}
              description={t("creatorsText")}
            />
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {creators.map((c) => (
                <li key={c.username}>
                  <CreatorCard creator={c} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section
          id="como-funciona"
          aria-labelledby="como-funciona-title"
          className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
        >
          <h2
            id="como-funciona-title"
            className="mb-10 text-3xl font-semibold sm:text-4xl"
          >
            {t("howItWorks")}
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="bg-card shadow-soft flex flex-col gap-3 rounded-2xl border p-6"
              >
                <Icon
                  className="text-link size-6"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <h3 className="text-xl font-semibold">{t(title)}</h3>
                <p className="text-muted-foreground">{t(text)}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="creadores-cta-title"
          className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6"
        >
          <div className="bg-ink text-paper grid gap-10 rounded-3xl p-8 sm:p-12 lg:grid-cols-2">
            <div className="space-y-4">
              <SparklesIcon
                className="text-signal size-7"
                strokeWidth={1.5}
                aria-hidden
              />
              <h2
                id="creadores-cta-title"
                className="text-3xl font-semibold sm:text-4xl"
              >
                {site("creatorTagline")}
              </h2>
              <p className="text-paper/70 max-w-xl">{t("sellText")}</p>
              <Button asChild variant="signal" size="lg">
                <Link href="/onboarding/creador">{t("sellCta")}</Link>
              </Button>
            </div>
            <div className="space-y-4">
              <h3 className="text-xl font-semibold">{t("notYet")}</h3>
              <p className="text-paper/70">{t("notYetText")}</p>
              <WaitlistForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
