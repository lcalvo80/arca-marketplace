import { toLocale } from "@/lib/i18n/locale";
import { JsonLd } from "@/components/seo/json-ld";
import { siteConfig } from "@/config/site";
import { productJsonLd } from "@/lib/seo/json-ld";
import { ChevronRightIcon, ExternalLinkIcon, FlagIcon } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { ArtifactGrid } from "@/components/marketplace/artifact-grid";
import { CreatorCard } from "@/components/marketplace/creator-card";
import { LivePreview } from "@/components/marketplace/live-preview";
import { ProductCompatibility } from "@/components/marketplace/product-compatibility";
import { ProductFacts } from "@/components/marketplace/product-facts";
import { ProductGallery } from "@/components/marketplace/product-gallery";
import { CreatorMarkdown } from "@/components/marketplace/markdown";
import { RatingStars } from "@/components/marketplace/rating-stars";
import { ShareButton } from "@/components/marketplace/share-button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { exploreHref } from "@/lib/catalog/filters";
import { categoryLabel } from "@/lib/i18n/category";
import { localizedAlternates } from "@/lib/i18n/metadata";
import {
  getArtifact,
  getCategories,
  getRelated,
  getReviews,
  type ArtifactDetail,
} from "@/lib/catalog/queries";
import { BuyBox, MobileBuyBar } from "./buy-box";
import { CreatorReply, FollowButtons, MyReview } from "./community";
import { PurchaseNotice } from "./purchase-notice";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/a/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "artifact",
  });
  const artifact = await getArtifact(slug);
  if (!artifact) return { title: t("notFound"), robots: { index: false } };
  return {
    title: artifact.title,
    description:
      artifact.tagline ||
      t("metaDescription", {
        title: artifact.title,
        creator: artifact.creatorName,
      }),
    alternates: localizedAlternates(locale, `/a/${artifact.slug}`),
    openGraph: {
      type: "website",
      title: artifact.title,
      description: artifact.tagline,
      url: `/a/${artifact.slug}`,
    },
  };
}

async function Reviews({ artifact }: { artifact: ArtifactDetail }) {
  const { rating, ratingCount: count } = artifact;
  const reviews = await getReviews(artifact.id);
  const t = await getTranslations("artifact");
  const format = await getFormatter();
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: "long" });
  return (
    <section aria-labelledby="valoraciones-title" className="space-y-4">
      <h2 id="valoraciones-title" className="text-2xl font-semibold">
        {t("reviews")}
      </h2>
      {count > 0 ? <RatingStars rating={rating} count={count} /> : null}
      <Suspense fallback={null}>
        <MyReview artifact={artifact} />
      </Suspense>
      {reviews.length === 0 ? (
        <p className="text-muted-foreground">{t("noReviews")}</p>
      ) : (
        <ul className="space-y-4">
          {reviews.map((r) => (
            <li key={r.id} className="space-y-2 rounded-2xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{r.authorName}</span>
                <RatingStars rating={r.rating} />
              </div>
              {r.body ? (
                <p className="text-foreground/90 whitespace-pre-line">
                  {r.body}
                </p>
              ) : null}
              <p className="text-muted-foreground text-xs">
                {date(r.createdAt)}
                {r.edited ? t("edited") : null}
              </p>
              {r.reply ? (
                <div className="bg-muted/60 ml-4 space-y-1 rounded-xl border-l-2 p-3">
                  <p className="text-sm font-medium">
                    {t("replyFrom", { name: artifact.creatorName })}
                  </p>
                  <p className="text-foreground/90 text-sm whitespace-pre-line">
                    {r.reply.body}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {date(r.reply.createdAt)}
                  </p>
                </div>
              ) : null}
              <Suspense fallback={null}>
                <CreatorReply
                  artifact={artifact}
                  reviewId={r.id}
                  reply={r.reply?.body ?? ""}
                />
              </Suspense>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Related({
  slug,
  category,
}: {
  slug: string;
  category: string | null;
}) {
  const items = await getRelated(slug, category);
  if (items.length === 0) return null;
  const t = await getTranslations("artifact");
  return (
    <section aria-labelledby="relacionados-title" className="space-y-6">
      <h2 id="relacionados-title" className="text-2xl font-semibold">
        {t("related")}
      </h2>
      <ArtifactGrid items={items} />
    </section>
  );
}

async function ArtifactContent({
  params,
}: {
  params: PageProps<"/[locale]/a/[slug]">["params"];
}) {
  const { slug } = await params;
  const [a, categories] = await Promise.all([
    getArtifact(slug),
    getCategories(),
  ]);
  if (!a) notFound();
  // La portada ya se muestra arriba: la galería enseña el resto (CAT-04).
  const gallery = a.media;
  const t = await getTranslations("artifact");
  const licenses = await getTranslations("licenses");
  const format = await getFormatter();
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: "long" });
  const categoryName = categoryLabel(
    categories,
    toLocale(await getLocale()),
    a.categorySlug,
    a.categoryName,
  );

  return (
    <>
      <JsonLd
        data={productJsonLd(`${siteConfig.url}/${await getLocale()}`, a)}
      />
      <Suspense fallback={null}>
        <PurchaseNotice />
      </Suspense>
      <nav
        aria-label={t("breadcrumbs")}
        className="text-muted-foreground mb-6 text-sm"
      >
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link
              href="/explore"
              className="hover:text-foreground underline-offset-4 hover:underline"
            >
              {t("explore")}
            </Link>
          </li>
          {a.categorySlug && categoryName ? (
            <li className="flex items-center gap-1">
              <ChevronRightIcon className="size-3.5" aria-hidden />
              <Link
                href={exploreHref({ category: a.categorySlug })}
                className="hover:text-foreground underline-offset-4 hover:underline"
              >
                {categoryName}
              </Link>
            </li>
          ) : null}
        </ol>
      </nav>

      <div className="grid gap-10 pb-24 lg:grid-cols-[1fr_20rem] lg:pb-0">
        <article className="min-w-0 space-y-10">
          <header className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {categoryName ? (
                <Badge variant="secondary">{categoryName}</Badge>
              ) : null}
              <Badge variant="outline">{licenses(a.license)}</Badge>
            </div>
            <h1 className="text-4xl leading-tight font-semibold sm:text-5xl">
              {a.title}
            </h1>
            {a.tagline ? (
              <p className="text-muted-foreground text-lg sm:text-xl">
                {a.tagline}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span>
                {t("by")}{" "}
                <Link
                  href={`/c/${a.creatorUsername}`}
                  className="text-link font-medium underline-offset-4 hover:underline"
                >
                  {a.creatorName}
                </Link>
              </span>
              {a.ratingCount > 0 ? (
                <RatingStars rating={a.rating} count={a.ratingCount} />
              ) : null}
              {a.publishedAt ? (
                <span className="text-muted-foreground">
                  {t("publishedOn", { date: date(a.publishedAt) })}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <ShareButton title={a.title} campaign={`artifact-${a.slug}`} />
              <Suspense fallback={null}>
                <FollowButtons artifact={a} />
              </Suspense>
            </div>
          </header>

          {a.demoUrl ? (
            <LivePreview slug={a.slug} title={a.title} />
          ) : a.coverUrl ? (
            <div className="bg-muted relative aspect-[16/10] overflow-hidden rounded-2xl border">
              <Image
                src={a.coverUrl}
                alt={t("coverOf", { title: a.title })}
                fill
                priority
                sizes="(min-width: 1024px) 66vw, 100vw"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="bg-hero-grain text-muted-foreground flex aspect-[16/10] items-center justify-center rounded-2xl border p-6 text-center">
              {t("noPreview")}
            </div>
          )}

          <ProductGallery media={gallery} title={a.title} />

          <section aria-labelledby="descripcion-title" className="space-y-4">
            <h2 id="descripcion-title" className="text-2xl font-semibold">
              {t("description")}
            </h2>
            {a.descriptionMd ? (
              <CreatorMarkdown>{a.descriptionMd}</CreatorMarkdown>
            ) : (
              <p className="text-muted-foreground">{t("noDescription")}</p>
            )}
            {a.tags.length > 0 ? (
              <ul className="flex flex-wrap gap-2" aria-label={t("tags")}>
                {a.tags.map((tag) => (
                  <li key={tag}>
                    <Link href={exploreHref({ q: tag })}>
                      <Badge variant="outline">#{tag}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {a.requirementsMd ? (
            <section aria-labelledby="requisitos-title" className="space-y-4">
              <h2 id="requisitos-title" className="text-2xl font-semibold">
                {t("requirements")}
              </h2>
              <CreatorMarkdown>{a.requirementsMd}</CreatorMarkdown>
            </section>
          ) : null}

          {a.claudeShareUrl ? (
            <p>
              <a
                href={a.claudeShareUrl}
                target="_blank"
                rel="nofollow ugc noopener noreferrer"
                className="text-link inline-flex min-h-11 items-center gap-1 font-medium underline-offset-4 hover:underline"
              >
                {t("creatorVersion")}
                <ExternalLinkIcon className="size-4" aria-hidden />
              </a>
            </p>
          ) : null}

          {a.versions.length > 0 ? (
            <section aria-labelledby="cambios-title" className="space-y-4">
              <h2 id="cambios-title" className="text-2xl font-semibold">
                {t("versions")}
              </h2>
              <ol className="space-y-4">
                {a.versions.map((v) => (
                  <li key={v.version} className="space-y-1 border-l-2 pl-4">
                    <p className="font-mono text-sm font-medium">
                      v{v.version}{" "}
                      <span className="text-muted-foreground font-sans font-normal">
                        · {date(v.createdAt)}
                      </span>
                    </p>
                    {v.changelogMd ? (
                      <CreatorMarkdown className="text-sm">
                        {v.changelogMd}
                      </CreatorMarkdown>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <Suspense fallback={<PageSkeleton />}>
            <Reviews artifact={a} />
          </Suspense>
        </article>

        <aside
          aria-label={t("aside")}
          className="space-y-4 lg:sticky lg:top-24 lg:self-start"
        >
          <div className="hidden lg:block">
            <BuyBox artifact={a} />
          </div>
          <ProductFacts artifact={a} />
          <ProductCompatibility entries={a.compatibility} />
          <CreatorCard creator={a.creator} />
          <p className="px-1">
            <Link
              href={`/denunciar?a=${a.slug}`}
              rel="nofollow"
              className="text-muted-foreground inline-flex min-h-11 items-center gap-1.5 text-sm underline-offset-4 hover:underline"
            >
              <FlagIcon className="size-4" aria-hidden />
              {t("report")}
            </Link>
          </p>
        </aside>
      </div>

      <div className="mt-16">
        <Suspense fallback={null}>
          <Related slug={a.slug} category={a.categorySlug} />
        </Suspense>
      </div>

      <MobileBuyBar artifact={a} />
    </>
  );
}

/** Hueco con la forma de la ficha: cabecera, portada y caja de compra. */
function ArtifactSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem]" aria-hidden>
      <div className="space-y-10">
        <div className="space-y-4">
          <Skeleton className="h-6 w-40 rounded-full" />
          <Skeleton className="h-12 w-3/4 rounded-xl" />
          <Skeleton className="h-6 w-full rounded-lg" />
        </div>
        <Skeleton className="aspect-[16/10] rounded-2xl" />
      </div>
      <Skeleton className="hidden h-64 rounded-2xl lg:block" />
    </div>
  );
}

export default function ArtifactPage({
  params,
}: PageProps<"/[locale]/a/[slug]">) {
  return (
    <PageShell>
      <Suspense fallback={<ArtifactSkeleton />}>
        <ArtifactContent params={params} />
      </Suspense>
    </PageShell>
  );
}
