import { ArrowLeftIcon, CheckIcon, ExternalLinkIcon } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { FileUpload } from "@/components/dashboard/file-upload";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { localePath } from "@/lib/i18n/redirect";
import { storageUrl } from "@/lib/catalog/storage";
import {
  getMyArtifact,
  getRunningPackage,
  type CreatorArtifact,
} from "@/lib/creator/queries";
import { getInstallStats } from "@/lib/library/queries";
import { missingForReview } from "@/lib/creator/schemas";
import { MAX_SCREENSHOTS, PACKAGE_TEMPLATE_URL } from "@/lib/upload/limits";
import { livePreviewEnabled } from "@/lib/flags";
import { formatBps } from "@/lib/fees";
import { intlLocale, toLocale, type Locale } from "@/lib/i18n/locale";
import { requireUser } from "@/lib/supabase/session";
import {
  countsAsPackage,
  hasReason,
  wasPublished,
} from "@/lib/versions/status";
import { createPublicClient } from "@/lib/supabase/public";
import { cn } from "@/lib/utils";
import { DetailsForm } from "./details-form";
import { RemoveDemoButton, RemoveMediaButton } from "./media-buttons";
import { PricingForm } from "./pricing-form";
import { SubmitPanel } from "./submit-panel";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/artefactos/[id]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "dashboardEditor",
  });
  return { title: t("title"), robots: { index: false } };
}

const STEPS = [
  { key: "archivos" },
  { key: "detalles" },
  { key: "precio" },
  { key: "enviar" },
] as const;
/** Lo que se completa en el primer paso; el resto, en los detalles. */
const FILE_NEEDS = new Set(["needPackage", "needCover"]);
type Step = (typeof STEPS)[number]["key"];
type T = Awaited<ReturnType<typeof getTranslations<"dashboardEditor">>>;

function missingFor(artifact: CreatorArtifact) {
  return missingForReview({
    title: artifact.title,
    tagline: artifact.tagline,
    descriptionMd: artifact.descriptionMd,
    categoryId: artifact.categoryId,
    coverPath: artifact.coverPath,
    hasPackage: artifact.versions.some((v) => countsAsPackage(v.reviewStatus)),
  });
}

/** Pasos que ya tienen todo lo que pide la revisión: solo esos llevan ✓. */
function completedSteps(artifact: CreatorArtifact): Set<Step> {
  const missing = missingFor(artifact);
  const done = new Set<Step>();
  if (!missing.some((m) => FILE_NEEDS.has(m))) done.add("archivos");
  if (!missing.some((m) => !FILE_NEEDS.has(m))) {
    done.add("detalles");
    // El precio nace en 0 €: se da por visto cuando los detalles están listos.
    done.add("precio");
  }
  if (artifact.status === "approved" || artifact.status === "pending_review")
    done.add("enviar");
  return done;
}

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
    redirect((await localePath())("/onboarding/creador"));
  const { id } = await params;
  const { paso } = await searchParams;
  const [artifact, t, locale] = await Promise.all([
    getMyArtifact(id),
    getTranslations("dashboardEditor"),
    getLocale().then(toLocale),
  ]);
  if (!artifact) notFound();
  const step: Step = STEPS.some((s) => s.key === paso)
    ? (paso as Step)
    : "archivos";
  const published = artifact.status === "approved";
  const editable = artifact.status !== "archived";
  const index = STEPS.findIndex((s) => s.key === step);
  const done = completedSteps(artifact);

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link
          href="/dashboard"
          className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.5} aria-hidden />
          {t("back")}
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
            <p className="font-medium">{t("rejectedTitle")}</p>
            <p className="text-muted-foreground">{artifact.rejectionReason}</p>
            <p className="mt-2">{t("rejectedFix")}</p>
          </div>
        ) : null}
        {published ? (
          <p className="text-muted-foreground text-sm">
            {t.rich("publishedNote", {
              link: (chunks) => (
                <Link
                  href={`/dashboard/artefactos/${artifact.id}/version`}
                  className="text-link underline"
                >
                  {chunks}
                </Link>
              ),
            })}
          </p>
        ) : null}
        {artifact.status === "pending_review" ? (
          <p className="text-muted-foreground text-sm">{t("inReview")}</p>
        ) : null}
      </div>

      <nav aria-label={t("steps.label")}>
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
                    done.has(s.key) &&
                      "bg-primary text-primary-foreground border-transparent",
                  )}
                  aria-hidden
                >
                  {done.has(s.key) ? <CheckIcon className="size-3.5" /> : i + 1}
                </span>
                <span>
                  {t(`steps.${s.key}`)}
                  {done.has(s.key) ? (
                    <span className="sr-only"> ({t("steps.done")})</span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      {!editable ? (
        <p className="text-muted-foreground">{t("archived")}</p>
      ) : step === "archivos" ? (
        <FilesStep artifact={artifact} t={t} />
      ) : step === "detalles" ? (
        <DetailsStep artifact={artifact} t={t} locale={locale} />
      ) : step === "precio" ? (
        <PricingStep artifact={artifact} t={t} locale={locale} />
      ) : (
        <ReviewStep artifact={artifact} t={t} />
      )}

      {editable ? (
        <div className="flex justify-between border-t pt-6">
          {index > 0 ? (
            <Button asChild variant="outline">
              <Link
                href={`/dashboard/artefactos/${artifact.id}?paso=${STEPS[index - 1].key}`}
              >
                {t("previous")}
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
                {t("next")}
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
  t,
}: {
  versions: CreatorArtifact["versions"];
  t: T;
}) {
  if (versions.length < 2 && !versions.some((v) => hasReason(v.reviewStatus)))
    return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">
        {t("history", { count: versions.length })}
      </summary>
      <ul className="mt-3 divide-y rounded-2xl border">
        {versions.map((v) => (
          <li key={v.id} className="space-y-1 p-3">
            <p>
              <strong>{v.version}</strong> ·{" "}
              {v.reviewStatus === "approved" && v.isCurrent
                ? t("versionStatus.published")
                : t(`versionStatus.${v.reviewStatus}`)}
            </p>
            {hasReason(v.reviewStatus) && v.rejectionReason ? (
              <p className="text-muted-foreground">
                {t("reason", { reason: v.rejectionReason })}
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
async function InstallStats({ artifactId, t }: { artifactId: string; t: T }) {
  const stats = await getInstallStats(artifactId);
  if (stats.length === 0) return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">
        {t("installs.title")}
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-muted-foreground">
            <tr>
              <th scope="col" className="py-1 pr-4 font-medium">
                {t("installs.version")}
              </th>
              <th scope="col" className="py-1 pr-4 font-medium">
                {t("installs.downloaders")}
              </th>
              <th scope="col" className="py-1 pr-4 font-medium">
                {t("installs.installed")}
              </th>
              <th scope="col" className="py-1 pr-4 font-medium">
                {t("installs.needsHelp")}
              </th>
              <th scope="col" className="py-1 font-medium">
                {t("installs.unknown")}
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

async function FilesStep({ artifact, t }: { artifact: CreatorArtifact; t: T }) {
  const running = await getRunningPackage(artifact.id);
  const pkg = artifact.versions[0];
  const published = artifact.versions.some((v) => wasPublished(v.reviewStatus));
  const cover = storageUrl("artifact-media", artifact.coverPath);
  return (
    <div className="space-y-12">
      <Section title={t("package.title")} description={t("package.lead")}>
        <p className="text-sm">
          {t.rich("package.template", {
            link: (chunks) => (
              <a
                href={PACKAGE_TEMPLATE_URL}
                download
                className="font-medium underline underline-offset-4"
              >
                {chunks}
              </a>
            ),
          })}
        </p>
        {pkg ? (
          <p className="text-sm">
            {t.rich("package.current", {
              name: pkg.fileName,
              size: formatSize(pkg.fileSize),
              version: pkg.version,
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
        ) : null}
        <VersionHistory versions={artifact.versions} t={t} />
        {published ? <InstallStats artifactId={artifact.id} t={t} /> : null}
        {published ? (
          <Button asChild variant="outline">
            <Link href={`/dashboard/artefactos/${artifact.id}/version`}>
              {t("package.newVersion")}
            </Link>
          </Button>
        ) : (
          <FileUpload
            artifactId={artifact.id}
            purpose="package"
            label={pkg ? t("package.replace") : t("package.upload")}
            hint={t("package.hint")}
            accept=".zip"
            running={running}
          />
        )}
      </Section>

      {livePreviewEnabled() || artifact.demoPath ? (
        <Section
          title={t("demo.title")}
          description={
            livePreviewEnabled() ? t("demo.lead") : t("review.demoOff")
          }
        >
          {artifact.demoPath ? (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span>{t("demo.has")}</span>
              <a
                href={`/preview/borrador/${artifact.id}`}
                target="_blank"
                rel="noopener"
                className="text-link inline-flex items-center gap-1 underline"
              >
                {t("demo.try")}{" "}
                <ExternalLinkIcon className="size-3.5" aria-hidden />
              </a>
              <RemoveDemoButton artifactId={artifact.id} />
            </div>
          ) : null}
          <FileUpload
            artifactId={artifact.id}
            purpose="demo"
            label={artifact.demoPath ? t("demo.replace") : t("demo.upload")}
            hint={t("demo.hint")}
            accept=".html,.htm"
          />
        </Section>
      ) : null}

      <Section title={t("cover.title")} description={t("cover.lead")}>
        {cover ? (
          <Image
            src={cover}
            alt={t("cover.alt")}
            width={320}
            height={200}
            className="aspect-[16/10] w-80 rounded-xl border object-cover"
          />
        ) : null}
        <FileUpload
          artifactId={artifact.id}
          purpose="cover"
          label={cover ? t("cover.change") : t("cover.upload")}
          hint={t("cover.hint")}
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        />
      </Section>

      <Section
        title={t("media.title")}
        description={t("media.lead", { max: MAX_SCREENSHOTS })}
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
                      alt={m.alt || t("media.alt", { n: i + 1 })}
                      width={240}
                      height={150}
                      className="aspect-[16/10] rounded-xl border object-cover"
                    />
                  ) : (
                    <div className="bg-muted flex aspect-[16/10] items-center justify-center rounded-xl border text-sm">
                      {t("media.video")}
                    </div>
                  )}
                  <RemoveMediaButton
                    artifactId={artifact.id}
                    mediaId={m.id}
                    label={t("media.remove", { n: i + 1 })}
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
            label={t("media.add")}
            hint={t("media.hint")}
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm"
          />
        ) : null}
      </Section>
    </div>
  );
}

async function DetailsStep({
  artifact,
  t,
  locale,
}: {
  artifact: CreatorArtifact;
  t: T;
  locale: Locale;
}) {
  const categories = await getCategoryOptions(locale);
  const pending = artifact.versions.find((v) => v.reviewStatus === "pending");
  return (
    <Section title={t("details.title")} description={t("details.lead")}>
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

async function PricingStep({
  artifact,
  t,
  locale,
}: {
  artifact: CreatorArtifact;
  t: T;
  locale: Locale;
}) {
  const feeLabel = await getFeeLabel(locale);
  return (
    <Section title={t("pricing.title")}>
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

function ReviewStep({ artifact, t }: { artifact: CreatorArtifact; t: T }) {
  const missing = missingFor(artifact);
  return (
    <div className="space-y-10">
      <Section
        title={t("review.previewTitle")}
        description={
          livePreviewEnabled() ? t("review.previewLead") : t("review.demoOff")
        }
      >
        {artifact.demoPath ? (
          <div className="bg-card overflow-hidden rounded-2xl border">
            <iframe
              title={t("review.previewFrame", { title: artifact.title })}
              src={`/preview/borrador/${artifact.id}`}
              sandbox="allow-scripts"
              allow=""
              referrerPolicy="no-referrer"
              loading="lazy"
              className="h-[28rem] w-full bg-white"
            />
          </div>
        ) : livePreviewEnabled() ? (
          <p className="text-muted-foreground text-sm">{t("review.noDemo")}</p>
        ) : null}
      </Section>
      {artifact.status === "approved" ||
      artifact.status === "pending_review" ? (
        <p className="text-muted-foreground text-sm">
          {artifact.status === "approved"
            ? t("review.published")
            : t("review.inReview")}
        </p>
      ) : (
        <Section title={t("review.submitTitle")}>
          <SubmitPanel artifactId={artifact.id} missing={missing} />
        </Section>
      )}
    </div>
  );
}

async function getCategoryOptions(locale: Locale) {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("categories")
    .select("id, name_es, name_en")
    .order("sort_order");
  return (data ?? []).map((c) => ({
    id: c.id,
    name: locale === "en" ? c.name_en || c.name_es : c.name_es,
  }));
}

async function getFeeLabel(locale: Locale): Promise<string | null> {
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("platform_settings")
    .select("default_fee_bps")
    .maybeSingle();
  return data ? formatBps(data.default_fee_bps, intlLocale(locale)) : null;
}
