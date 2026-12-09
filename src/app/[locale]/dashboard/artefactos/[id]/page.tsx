import { ArrowLeftIcon, CheckIcon, ExternalLinkIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { FileUpload } from "@/components/dashboard/file-upload";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { storageUrl } from "@/lib/catalog/storage";
import { getMyArtifact, type CreatorArtifact } from "@/lib/creator/queries";
import { getInstallStats } from "@/lib/library/queries";
import { missingForReview } from "@/lib/creator/schemas";
import { MAX_SCREENSHOTS, PACKAGE_TEMPLATE_URL } from "@/lib/upload/limits";
import { requireUser } from "@/lib/supabase/session";
import {
  countsAsPackage,
  hasReason,
  versionLabel,
  wasPublished,
} from "@/lib/versions/status";
import { createPublicClient } from "@/lib/supabase/public";
import { cn } from "@/lib/utils";
import { DetailsForm } from "./details-form";
import { RemoveDemoButton, RemoveMediaButton } from "./media-buttons";
import { PricingForm } from "./pricing-form";
import { SubmitPanel } from "./submit-panel";

export const metadata: Metadata = {
  title: "Editar artefacto",
  robots: { index: false },
};

const STEPS = [
  { key: "archivos", label: "Archivos" },
  { key: "detalles", label: "Detalles" },
  { key: "precio", label: "Precio y licencia" },
  { key: "enviar", label: "Vista previa y enviar" },
] as const;
type Step = (typeof STEPS)[number]["key"];

export default function EditArtifactPage({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/artefactos/[id]">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Editor params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Editor({
  params,
  searchParams,
}: PageProps<"/[locale]/dashboard/artefactos/[id]">) {
  const user = await requireUser("/dashboard", ["creator", "admin"]);
  if (user.role === "creator" && !user.creatorAgreementAccepted)
    redirect("/onboarding/creador");
  const { id } = await params;
  const { paso } = await searchParams;
  const artifact = await getMyArtifact(id);
  if (!artifact) notFound();
  const step: Step = STEPS.some((s) => s.key === paso)
    ? (paso as Step)
    : "archivos";
  const published = artifact.status === "approved";
  const editable = artifact.status !== "archived";
  const index = STEPS.findIndex((s) => s.key === step);

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link
          href="/dashboard"
          className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.5} aria-hidden />
          Mis artefactos
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold sm:text-4xl">
            {artifact.title}
          </h1>
          <StatusBadge status={artifact.status} />
        </div>
        {artifact.status === "rejected" && artifact.rejectionReason ? (
          <div
            role="alert"
            className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
          >
            <p className="font-medium">Motivo del rechazo</p>
            <p className="text-muted-foreground">{artifact.rejectionReason}</p>
            <p className="mt-2">Corrígelo y vuelve a enviarlo a revisión.</p>
          </div>
        ) : null}
        {published ? (
          <p className="text-muted-foreground text-sm">
            Está publicado. Si cambias el contenido, los medios o la demo, deja
            de verse hasta que lo revisemos otra vez. Para cambiar el paquete,{" "}
            <Link
              href={`/dashboard/artefactos/${artifact.id}/version`}
              className="text-link underline"
            >
              sube una versión nueva
            </Link>
            : esa se revisa sin retirar el artefacto.
          </p>
        ) : null}
        {artifact.status === "pending_review" ? (
          <p className="text-muted-foreground text-sm">
            Lo estamos revisando. Puedes seguir haciendo cambios.
          </p>
        ) : null}
      </div>

      <nav aria-label="Pasos">
        <ol className="grid gap-2 sm:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.key}>
              <Link
                href={`/dashboard/artefactos/${artifact.id}?paso=${s.key}`}
                aria-current={s.key === step ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-sm",
                  s.key === step
                    ? "border-ring bg-card font-medium"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs",
                    i < index &&
                      "bg-primary text-primary-foreground border-transparent",
                  )}
                  aria-hidden
                >
                  {i < index ? <CheckIcon className="size-3.5" /> : i + 1}
                </span>
                {s.label}
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      {!editable ? (
        <p className="text-muted-foreground">
          Este artefacto está archivado. Restáuralo desde tu panel para
          editarlo.
        </p>
      ) : step === "archivos" ? (
        <FilesStep artifact={artifact} />
      ) : step === "detalles" ? (
        <DetailsStep artifact={artifact} />
      ) : step === "precio" ? (
        <PricingStep artifact={artifact} />
      ) : (
        <ReviewStep artifact={artifact} />
      )}

      {editable ? (
        <div className="flex justify-between border-t pt-6">
          {index > 0 ? (
            <Button asChild variant="outline">
              <Link
                href={`/dashboard/artefactos/${artifact.id}?paso=${STEPS[index - 1].key}`}
              >
                Anterior
              </Link>
            </Button>
          ) : (
            <span />
          )}
          {index < STEPS.length - 1 ? (
            <Button asChild>
              <Link
                href={`/dashboard/artefactos/${artifact.id}?paso=${STEPS[index + 1].key}`}
              >
                Siguiente
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">{title}</h2>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1048576).toFixed(1)} MB`;
}

/** Historial de versiones con su estado y, si lo hay, el motivo (MOD-04). */
function VersionHistory({
  versions,
}: {
  versions: CreatorArtifact["versions"];
}) {
  if (versions.length < 2 && !versions.some((v) => hasReason(v.reviewStatus)))
    return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">
        Historial de versiones ({versions.length})
      </summary>
      <ul className="mt-3 divide-y rounded-2xl border">
        {versions.map((v) => (
          <li key={v.id} className="space-y-1 p-3">
            <p>
              <strong>{v.version}</strong> ·{" "}
              {versionLabel(v.reviewStatus, v.isCurrent)}
            </p>
            {hasReason(v.reviewStatus) && v.rejectionReason ? (
              <p className="text-muted-foreground">
                Motivo: {v.rejectionReason}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * LIB-06: lo que declaran los compradores. Descargar no es instalar: quien
 * descargó y no respondió cuenta como «sin respuesta».
 */
async function InstallStats({ artifactId }: { artifactId: string }) {
  const stats = await getInstallStats(artifactId);
  if (stats.length === 0) return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">
        Instalaciones declaradas por los compradores
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-muted-foreground">
            <tr>
              <th scope="col" className="py-1 pr-4 font-medium">
                Versión
              </th>
              <th scope="col" className="py-1 pr-4 font-medium">
                Descargaron
              </th>
              <th scope="col" className="py-1 pr-4 font-medium">
                Instalado
              </th>
              <th scope="col" className="py-1 pr-4 font-medium">
                Necesitan ayuda
              </th>
              <th scope="col" className="py-1 font-medium">
                Sin respuesta
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.version} className="border-t">
                <td className="py-1 pr-4 font-mono">{s.version}</td>
                <td className="py-1 pr-4">{s.downloaders}</td>
                <td className="py-1 pr-4">{s.installed}</td>
                <td className="py-1 pr-4">{s.needsHelp}</td>
                <td className="py-1">{s.unknown}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function FilesStep({ artifact }: { artifact: CreatorArtifact }) {
  const pkg = artifact.versions[0];
  const published = artifact.versions.some((v) => wasPublished(v.reviewStatus));
  const cover = storageUrl("artifact-media", artifact.coverPath);
  return (
    <div className="space-y-12">
      <Section
        title="Paquete"
        description="Lo que recibe quien lo compra: un .zip con artifact.html, INSTALL.md, PROMPT.md, LICENSE.md y TESTS.md en la raíz. Hasta 25 MB y 200 archivos. Arca añade el manifiesto con la huella de cada archivo."
      >
        <p className="text-sm">
          <a
            href={PACKAGE_TEMPLATE_URL}
            download
            className="font-medium underline underline-offset-4"
          >
            Descarga la plantilla del paquete
          </a>{" "}
          y sustituye los ejemplos por los tuyos.
        </p>
        {pkg ? (
          <p className="text-sm">
            Archivo actual: <strong>{pkg.fileName}</strong> (
            {formatSize(pkg.fileSize)}) · versión {pkg.version}
          </p>
        ) : null}
        <VersionHistory versions={artifact.versions} />
        {published ? <InstallStats artifactId={artifact.id} /> : null}
        {published ? (
          <Button asChild variant="outline">
            <Link href={`/dashboard/artefactos/${artifact.id}/version`}>
              Subir una versión nueva
            </Link>
          </Button>
        ) : (
          <FileUpload
            artifactId={artifact.id}
            purpose="package"
            label={pkg ? "Sustituir el paquete" : "Sube el paquete"}
            hint=".zip con la estructura de la plantilla · máximo 25 MB"
            accept=".zip"
          />
        )}
      </Section>

      <Section
        title="Demo para la vista previa (opcional)"
        description="Un .html que cualquiera puede probar en la ficha antes de comprar. Se muestra aislado: sin acceso a internet ni a la cuenta de quien lo prueba. Hasta 5 MB."
      >
        {artifact.demoPath ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>Ya tiene demo.</span>
            <a
              href={`/preview/borrador/${artifact.id}`}
              target="_blank"
              rel="noopener"
              className="text-link inline-flex items-center gap-1 underline"
            >
              Probarla <ExternalLinkIcon className="size-3.5" aria-hidden />
            </a>
            <RemoveDemoButton artifactId={artifact.id} />
          </div>
        ) : null}
        <FileUpload
          artifactId={artifact.id}
          purpose="demo"
          label={artifact.demoPath ? "Sustituir la demo" : "Sube la demo"}
          hint=".html · máximo 5 MB"
          accept=".html,.htm"
        />
      </Section>

      <Section
        title="Portada"
        description="La imagen de la tarjeta en el catálogo. Mejor en 16:10, como 1600 × 1000."
      >
        {cover ? (
          <Image
            src={cover}
            alt="Portada actual"
            width={320}
            height={200}
            className="aspect-[16/10] w-80 rounded-xl border object-cover"
          />
        ) : null}
        <FileUpload
          artifactId={artifact.id}
          purpose="cover"
          label={cover ? "Cambiar la portada" : "Sube la portada"}
          hint="PNG, JPG, WebP, GIF o AVIF · máximo 10 MB"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        />
      </Section>

      <Section
        title="Capturas y vídeo"
        description={`Hasta ${MAX_SCREENSHOTS}. Puedes incluir un vídeo o GIF corto (MP4 o WebM).`}
      >
        {artifact.media.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {artifact.media.map((m, i) => {
              const url = storageUrl("artifact-media", m.path);
              return (
                <li key={m.id} className="space-y-2">
                  {m.type === "image" && url ? (
                    <Image
                      src={url}
                      alt={m.alt || `Captura ${i + 1}`}
                      width={240}
                      height={150}
                      className="aspect-[16/10] rounded-xl border object-cover"
                    />
                  ) : (
                    <div className="bg-muted flex aspect-[16/10] items-center justify-center rounded-xl border text-sm">
                      Vídeo
                    </div>
                  )}
                  <RemoveMediaButton
                    artifactId={artifact.id}
                    mediaId={m.id}
                    label={`Quitar ${i + 1}`}
                  />
                </li>
              );
            })}
          </ul>
        ) : null}
        {artifact.media.length < MAX_SCREENSHOTS ? (
          <FileUpload
            artifactId={artifact.id}
            purpose="screenshot"
            label="Añade una captura o un vídeo"
            hint="Imagen o vídeo · máximo 10 MB"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm"
          />
        ) : null}
      </Section>
    </div>
  );
}

async function DetailsStep({ artifact }: { artifact: CreatorArtifact }) {
  const categories = await getCategoryOptions();
  const pending = artifact.versions.find((v) => v.reviewStatus === "pending");
  return (
    <Section
      title="Detalles"
      description="Lo que verá la gente en la ficha del artefacto."
    >
      <DetailsForm
        artifactId={artifact.id}
        autosave={artifact.status !== "approved"}
        categories={categories}
        hasPendingVersion={Boolean(pending)}
        initial={{
          title: artifact.title,
          tagline: artifact.tagline,
          descriptionMd: artifact.descriptionMd,
          categoryId: artifact.categoryId,
          tags: artifact.tags,
          requirementsMd: artifact.requirementsMd,
          claudeShareUrl: artifact.claudeShareUrl,
          instructionsMd: pending?.instructionsMd ?? null,
        }}
      />
    </Section>
  );
}

async function PricingStep({ artifact }: { artifact: CreatorArtifact }) {
  const feeLabel = await getFeeLabel();
  return (
    <Section title="Precio y licencia">
      <PricingForm
        artifactId={artifact.id}
        autosave={artifact.status !== "approved"}
        feeLabel={feeLabel}
        initial={{
          priceCents: artifact.priceCents,
          currency: artifact.currency,
          license: artifact.license,
        }}
      />
    </Section>
  );
}

function ReviewStep({ artifact }: { artifact: CreatorArtifact }) {
  const missing = missingForReview({
    title: artifact.title,
    tagline: artifact.tagline,
    descriptionMd: artifact.descriptionMd,
    categoryId: artifact.categoryId,
    coverPath: artifact.coverPath,
    hasPackage: artifact.versions.some((v) => countsAsPackage(v.reviewStatus)),
  });
  return (
    <div className="space-y-10">
      <Section
        title="Vista previa"
        description="Así se verá la demo en la ficha, aislada del resto de la web."
      >
        {artifact.demoPath ? (
          <div className="bg-card overflow-hidden rounded-2xl border">
            <iframe
              title={`Vista previa de ${artifact.title}`}
              src={`/preview/borrador/${artifact.id}`}
              sandbox="allow-scripts"
              allow=""
              referrerPolicy="no-referrer"
              loading="lazy"
              className="h-[28rem] w-full bg-white"
            />
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            No has subido demo. Es opcional, pero ayuda mucho a vender: la gente
            puede probarlo antes de comprar.
          </p>
        )}
      </Section>
      {artifact.status === "approved" ||
      artifact.status === "pending_review" ? (
        <p className="text-muted-foreground text-sm">
          {artifact.status === "approved"
            ? "Ya está publicado."
            : "Ya está en revisión."}
        </p>
      ) : (
        <Section title="Enviar a revisión">
          <SubmitPanel artifactId={artifact.id} missing={missing} />
        </Section>
      )}
    </div>
  );
}

async function getCategoryOptions() {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("categories")
    .select("id, name_es")
    .order("sort_order");
  return (data ?? []).map((c) => ({ id: c.id, name: c.name_es }));
}

async function getFeeLabel(): Promise<string | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("platform_settings")
    .select("default_fee_bps")
    .maybeSingle();
  return data
    ? `${new Intl.NumberFormat("es-ES").format(data.default_fee_bps / 100)} %`
    : null;
}
