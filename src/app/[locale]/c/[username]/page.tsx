import { toLocale } from "@/lib/i18n/locale";
import { JsonLd } from "@/components/seo/json-ld";
import { siteConfig } from "@/config/site";
import { profileJsonLd } from "@/lib/seo/json-ld";
import { GlobeIcon } from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { ArtifactGrid } from "@/components/marketplace/artifact-grid";
import { initials } from "@/components/marketplace/creator-card";
import { EmptyState } from "@/components/marketplace/empty-state";
import { ShareButton } from "@/components/marketplace/share-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getCreator } from "@/lib/catalog/queries";
import { localizedAlternates } from "@/lib/i18n/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/c/[username]">): Promise<Metadata> {
  const { locale, username } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "creator",
  });
  const creator = await getCreator(username);
  if (!creator) return { title: t("notFound"), robots: { index: false } };
  return {
    title: `${creator.name} (@${creator.username})`,
    description: creator.bio || t("metaDescription", { name: creator.name }),
    alternates: localizedAlternates(locale, `/c/${creator.username}`),
    openGraph: {
      type: "profile",
      title: creator.name,
      username: creator.username,
      url: `/c/${creator.username}`,
      description: creator.bio ?? undefined,
    },
  };
}

function safeHost(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:"
      ? u.hostname
      : null;
  } catch {
    return null;
  }
}

async function CreatorContent({
  params,
}: {
  params: PageProps<"/[locale]/c/[username]">["params"];
}) {
  const { username } = await params;
  const c = await getCreator(username);
  if (!c) notFound();
  const websiteHost = c.website ? safeHost(c.website) : null;
  const t = await getTranslations("creator");
  const common = await getTranslations("common");
  const format = await getFormatter();

  return (
    <div className="space-y-12">
      <JsonLd
        data={profileJsonLd(`${siteConfig.url}/${await getLocale()}`, c)}
      />
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Avatar className="size-24 text-2xl">
          {c.avatarUrl ? <AvatarImage src={c.avatarUrl} alt="" /> : null}
          <AvatarFallback>{initials(c.name)}</AvatarFallback>
        </Avatar>
        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-4xl font-semibold">{c.name}</h1>
            {c.isFounding ? (
              <Badge variant="outline">{t("founding")}</Badge>
            ) : null}
          </div>
          <p className="text-muted-foreground">
            @{c.username}
            {c.creatorSince
              ? t("since", {
                  date: format.dateTime(new Date(c.creatorSince), {
                    month: "long",
                    year: "numeric",
                  }),
                })
              : ""}
          </p>
          {c.bio ? <p className="max-w-2xl text-lg">{c.bio}</p> : null}
          <div className="flex flex-wrap items-center gap-3">
            {c.website && websiteHost ? (
              <a
                href={c.website}
                target="_blank"
                rel="nofollow ugc noopener noreferrer"
                className="text-link inline-flex min-h-11 items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
              >
                <GlobeIcon className="size-4" strokeWidth={1.5} aria-hidden />
                {websiteHost}
              </a>
            ) : null}
            {Object.entries(c.socialLinks).map(([network, url]) => (
              <a
                key={network}
                href={url}
                target="_blank"
                rel="nofollow ugc noopener noreferrer"
                className="text-link inline-flex min-h-11 items-center text-sm font-medium capitalize underline-offset-4 hover:underline"
              >
                {network}
              </a>
            ))}
            <ShareButton title={c.name} campaign={`creator-${c.username}`} />
          </div>
        </div>
      </header>

      <section aria-labelledby="catalogo-title" className="space-y-6">
        <h2 id="catalogo-title" className="text-2xl font-semibold">
          {common("artifactCount", { count: c.artifacts.length })}
        </h2>
        {c.artifacts.length === 0 ? (
          <EmptyState title={t("emptyTitle")} description={t("emptyText")} />
        ) : (
          <ArtifactGrid items={c.artifacts} />
        )}
      </section>
    </div>
  );
}

export default function CreatorPage({
  params,
}: PageProps<"/[locale]/c/[username]">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <CreatorContent params={params} />
      </Suspense>
    </PageShell>
  );
}
