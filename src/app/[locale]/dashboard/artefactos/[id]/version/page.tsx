import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { localePath } from "@/lib/i18n/redirect";
import { getMyArtifact, getRunningPackage } from "@/lib/creator/queries";
import { nextVersion } from "@/lib/creator/schemas";
import { awaitsModeration, wasPublished } from "@/lib/versions/status";
import { toLocale } from "@/lib/i18n/locale";
import { requireUser } from "@/lib/supabase/session";
import { VersionForm } from "./version-form";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/artefactos/[id]/version">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "dashboardVersion",
  });
  return { title: t("title"), robots: { index: false } };
}

export default function NewVersionPage({
  params,
}: PageProps<"/[locale]/dashboard/artefactos/[id]/version">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <NewVersion params={params} />
      </Suspense>
    </PageShell>
  );
}

async function NewVersion({
  params,
}: Pick<PageProps<"/[locale]/dashboard/artefactos/[id]/version">, "params">) {
  const user = await requireUser("/dashboard", ["creator", "admin"]);
  if (user.role === "creator" && !user.creatorAgreementAccepted)
    redirect((await localePath())("/onboarding/creador"));
  const { id } = await params;
  const [artifact, running, t] = await Promise.all([
    getMyArtifact(id),
    getRunningPackage(id),
    getTranslations("dashboardVersion"),
  ]);
  if (!artifact) notFound();
  const published = artifact.versions.filter((v) =>
    wasPublished(v.reviewStatus),
  );
  if (published.length === 0)
    redirect((await localePath())(`/dashboard/artefactos/${id}?paso=archivos`));
  const pending = artifact.versions.find((v) =>
    awaitsModeration(v.reviewStatus),
  );
  const current = artifact.versions.find((v) => v.isCurrent) ?? published[0];

  return (
    <div className="max-w-2xl space-y-8">
      <div className="space-y-3">
        <Link
          href="/dashboard"
          className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.5} aria-hidden />
          {t("back")}
        </Link>
        <h1 className="text-3xl font-semibold">
          {t("heading", { title: artifact.title })}
        </h1>
        <p className="text-muted-foreground">
          {t("lead", { version: current.version })}
        </p>
      </div>
      {pending ? (
        <p role="status" className="bg-card rounded-2xl border p-4 text-sm">
          {pending.reviewStatus === "quarantined"
            ? t("pendingQuarantine", { version: pending.version })
            : t("pendingReview", { version: pending.version })}
        </p>
      ) : (
        <VersionForm
          artifactId={artifact.id}
          suggested={nextVersion(artifact.versions.map((v) => v.version))}
          instructions={current.instructionsMd}
          running={running}
        />
      )}
    </div>
  );
}
