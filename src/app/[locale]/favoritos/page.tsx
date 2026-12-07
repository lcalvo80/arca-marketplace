import { toLocale } from "@/lib/i18n/locale";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { ArtifactGrid } from "@/components/marketplace/artifact-grid";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";
import { getMyFavorites } from "@/lib/community/queries";
import { requireUser } from "@/lib/supabase/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/favoritos">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "favorites",
  });
  return { title: t("title"), robots: { index: false } };
}

export default async function FavoritesPage() {
  const t = await getTranslations("favorites");
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">{t("title")}</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Favorites />
      </Suspense>
    </PageShell>
  );
}

async function Favorites() {
  await requireUser("/favoritos");
  const items = await getMyFavorites();
  const t = await getTranslations("favorites");
  if (items.length === 0)
    return (
      <EmptyState
        title={t("emptyTitle")}
        description={t("emptyText")}
        action={
          <Button asChild>
            <Link href="/explore">{t("explore")}</Link>
          </Button>
        }
      />
    );
  return <ArtifactGrid items={items} />;
}
