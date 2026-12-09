import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { ReportForm } from "@/components/moderation/report-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { getArtifact } from "@/lib/catalog/queries";
import { toLocale } from "@/lib/i18n/locale";
import { getCurrentUser } from "@/lib/supabase/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/denunciar">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "report",
  });
  return { title: t("title"), robots: { index: false } };
}

/** Denunciar un producto (MOD-05): abierto a cualquiera, con o sin cuenta. */
export default async function ReportPage({
  searchParams,
}: PageProps<"/[locale]/denunciar">) {
  const t = await getTranslations("report");
  return (
    <PageShell>
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3">
          <h1 className="text-4xl font-semibold">{t("title")}</h1>
          <p className="text-muted-foreground text-lg">{t("lead")}</p>
        </header>
        <Suspense fallback={<Skeleton className="h-96 max-w-xl" />}>
          <Target searchParams={searchParams} />
        </Suspense>
      </div>
    </PageShell>
  );
}

async function Target({
  searchParams,
}: Pick<PageProps<"/[locale]/denunciar">, "searchParams">) {
  const { a } = await searchParams;
  const slug = typeof a === "string" ? a : "";
  const [t, artifact, user] = await Promise.all([
    getTranslations("report"),
    slug ? getArtifact(slug) : null,
    getCurrentUser(),
  ]);
  if (!artifact)
    return (
      <div className="space-y-3 rounded-2xl border p-6">
        <p className="font-medium">{t("noArtifact")}</p>
        <p className="text-muted-foreground">{t("noArtifactHint")}</p>
        <Link
          href="/explore"
          className="text-link inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
        >
          {t("explore")}
        </Link>
      </div>
    );
  return (
    <div className="space-y-6">
      <p className="bg-muted/50 rounded-2xl border p-4">
        {t.rich("about", {
          title: artifact.title,
          link: (chunks) => (
            <Link
              href={`/a/${artifact.slug}`}
              className="text-link font-medium underline-offset-4 hover:underline"
            >
              {chunks}
            </Link>
          ),
        })}
      </p>
      <ReportForm artifactId={artifact.id} signedIn={Boolean(user)} />
    </div>
  );
}
