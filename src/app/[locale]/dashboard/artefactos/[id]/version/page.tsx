import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { getMyArtifact } from "@/lib/creator/queries";
import { nextVersion } from "@/lib/creator/schemas";
import { awaitsModeration, wasPublished } from "@/lib/versions/status";
import { requireUser } from "@/lib/supabase/session";
import { VersionForm } from "./version-form";

export const metadata: Metadata = {
  title: "Nueva versión",
  robots: { index: false },
};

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
    redirect("/onboarding/creador");
  const { id } = await params;
  const artifact = await getMyArtifact(id);
  if (!artifact) notFound();
  const published = artifact.versions.filter((v) =>
    wasPublished(v.reviewStatus),
  );
  if (published.length === 0)
    redirect(`/dashboard/artefactos/${id}?paso=archivos`);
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
          Mis artefactos
        </Link>
        <h1 className="text-3xl font-semibold">
          Nueva versión de {artifact.title}
        </h1>
        <p className="text-muted-foreground">
          Versión actual: {current.version}. La nueva se revisa antes de llegar
          a quien lo compró; mientras tanto el artefacto sigue a la venta con la
          versión actual.
        </p>
      </div>
      {pending ? (
        <p role="status" className="bg-card rounded-2xl border p-4 text-sm">
          Ya tienes la versión {pending.version}{" "}
          {pending.reviewStatus === "quarantined"
            ? "en cuarentena mientras la investigamos"
            : "en revisión"}
          . Espera a que la revisemos para subir otra.
        </p>
      ) : (
        <VersionForm
          artifactId={artifact.id}
          suggested={nextVersion(artifact.versions.map((v) => v.version))}
          instructions={current.instructionsMd}
        />
      )}
    </div>
  );
}
