import { toLocale } from "@/lib/i18n/locale";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  DownloadIcon,
  ShieldCheckIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyText } from "@/components/dashboard/copy-text";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { CreatorMarkdown } from "@/components/marketplace/markdown";
import { ProductCompatibility } from "@/components/marketplace/product-compatibility";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { isUuid } from "@/lib/creator/paths";
import { DOWNLOAD_ERRORS } from "@/lib/library/download";
import {
  getLibraryEntry,
  getVersionCompatibility,
  type LibraryVersion,
} from "@/lib/library/queries";
import { requireUser } from "@/lib/supabase/session";
import { downloadArtifact } from "../actions";
import { InstallFeedback } from "./install-feedback";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/library/[id]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "guide",
  });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default function GuidePage(props: PageProps<"/[locale]/library/[id]">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Guide {...props} />
      </Suspense>
    </PageShell>
  );
}

function DownloadButton({
  artifactId,
  version,
  label,
  variant = "default",
}: {
  artifactId: string;
  version: string;
  label: string;
  variant?: "default" | "outline";
}) {
  return (
    <form action={downloadArtifact}>
      <input type="hidden" name="artifactId" value={artifactId} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="from" value="guide" />
      <Button type="submit" variant={variant}>
        <DownloadIcon aria-hidden />
        {label}
      </Button>
    </form>
  );
}

/**
 * LIB-03 / POR-03: guía de instalación de la versión que le toca, con el
 * prompt exacto, la prueba inicial y qué hacer si algo falla. Nunca pide
 * credenciales de Claude.
 */
async function Guide({
  params,
  searchParams,
}: PageProps<"/[locale]/library/[id]">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  await requireUser(`/library/${id}`);
  const entry = await getLibraryEntry(id);
  if (!entry) notFound();
  const { item, versions } = entry;
  const { error } = await searchParams;
  const t = await getTranslations("guide");
  const errors = await getTranslations("downloadErrors");
  const format = await getFormatter();
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: "medium" });
  const message =
    typeof error === "string" && Object.hasOwn(DOWNLOAD_ERRORS, error)
      ? errors(error as keyof typeof DOWNLOAD_ERRORS)
      : null;
  const version = versions.find((v) => v.id === item.versionId) ?? null;
  const compat = version ? await getVersionCompatibility(version.id) : [];
  // Caso de soporte con el artefacto, la versión y el pedido ya enlazados (SUP-03).
  const helpHref = `/account/tickets/nuevo?${new URLSearchParams({
    tema: "compatibility",
    artifact: item.artifactId,
    ...(item.versionId ? { version: item.versionId } : {}),
    ...(item.orderId ? { order: item.orderId } : {}),
  }).toString()}`;

  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-3">
        <Link
          href="/library"
          className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"
        >
          <ArrowLeftIcon aria-hidden className="size-4" />
          {t("back")}
        </Link>
        <h1 className="text-3xl font-semibold">
          {t("title", { title: item.title })}
        </h1>
        {version ? (
          <p className="text-muted-foreground text-sm">
            {t("forVersion", {
              version: version.version,
              date: date(version.releasedAt),
            })}
          </p>
        ) : null}
      </header>

      {message ? (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
        >
          {message}
        </p>
      ) : null}
      {item.withdrawn ? (
        <div
          role="alert"
          className="border-destructive/40 bg-destructive/5 space-y-1 rounded-2xl border p-4 text-sm"
        >
          <p className="flex items-center gap-2 font-medium">
            <AlertTriangleIcon aria-hidden className="size-4" />
            {t("withdrawnTitle", { version: item.withdrawn.version })}
          </p>
          {item.withdrawn.reason ? <p>{item.withdrawn.reason}</p> : null}
          <p>{t("withdrawnLocalCopy")}</p>
        </div>
      ) : null}
      {item.newerNotIncluded ? (
        <p className="bg-muted rounded-2xl p-4 text-sm">
          {t("newerNotIncluded")}
        </p>
      ) : null}

      {!version ? (
        <p className="text-muted-foreground">{t("noVersion")}</p>
      ) : (
        <>
          <section aria-labelledby="before" className="space-y-3">
            <h2 id="before" className="text-xl font-semibold">
              {t("beforeTitle")}
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              <li>{t("beforeAccount")}</li>
              <li>{t("beforeComputer")}</li>
              <li className="font-medium">{t("beforeNoCredentials")}</li>
            </ul>
            <ProductCompatibility entries={compat} />
          </section>

          <section aria-labelledby="steps" className="space-y-4">
            <h2 id="steps" className="text-xl font-semibold">
              {t("stepsTitle")}
            </h2>
            <ol className="space-y-6">
              <Step n={1} title={t("step1Title")}>
                <DownloadButton
                  artifactId={item.artifactId}
                  version={version.version}
                  label={t("downloadVersion", { version: version.version })}
                />
                <Fingerprint version={version} t={t} />
              </Step>
              <Step n={2} title={t("step2Title")}>
                <p>{t("step2Text")}</p>
              </Step>
              <Step n={3} title={t("step3Title")}>
                <p>{t("step3Text")}</p>
              </Step>
              <Step n={4} title={t("step4Title")}>
                <p>{t("step4Text")}</p>
              </Step>
              <Step n={5} title={t("step5Title")}>
                {version.promptMd ? (
                  <div className="space-y-2">
                    <div className="flex justify-end">
                      <CopyText
                        label={t("promptLabel")}
                        text={version.promptMd}
                      />
                    </div>
                    <pre
                      aria-label={t("promptLabel")}
                      className="bg-muted max-h-80 overflow-auto rounded-xl p-4 text-xs whitespace-pre-wrap"
                    >
                      {version.promptMd}
                    </pre>
                  </div>
                ) : (
                  <p>{t("promptInZip")}</p>
                )}
              </Step>
              <Step n={6} title={t("step6Title")}>
                {version.testsMd ? (
                  <CreatorMarkdown className="text-sm">
                    {version.testsMd}
                  </CreatorMarkdown>
                ) : (
                  <p>{t("testsInZip")}</p>
                )}
              </Step>
              <Step n={7} title={t("step7Title")}>
                {version.downloaded ? (
                  <InstallFeedback
                    artifactId={item.artifactId}
                    versionId={version.id}
                    current={version.installResult}
                  />
                ) : (
                  <p>{t("feedbackAfterDownload")}</p>
                )}
              </Step>
            </ol>
          </section>

          {version.instructionsMd ? (
            <details className="rounded-2xl border p-4">
              <summary className="cursor-pointer font-medium">
                {t("creatorInstructions")}
              </summary>
              <CreatorMarkdown className="mt-3 text-sm">
                {version.instructionsMd}
              </CreatorMarkdown>
            </details>
          ) : null}

          <section aria-labelledby="trouble" className="space-y-3">
            <h2 id="trouble" className="text-xl font-semibold">
              {t("troubleTitle")}
            </h2>
            <dl className="space-y-3 text-sm">
              {(["Attach", "Version", "Result", "Old"] as const).map((k) => (
                <div key={k}>
                  <dt className="font-medium">{t(`trouble${k}Q`)}</dt>
                  <dd className="text-muted-foreground">{t(`trouble${k}A`)}</dd>
                </div>
              ))}
            </dl>
            <Button asChild variant="outline">
              <Link href={helpHref}>{t("contact")}</Link>
            </Button>
          </section>
        </>
      )}

      {versions.length > 0 ? (
        <section aria-labelledby="versions" className="space-y-3">
          <h2 id="versions" className="text-xl font-semibold">
            {t("versionsTitle")}
          </h2>
          <p className="text-muted-foreground text-sm">{t("versionsIntro")}</p>
          <ul className="divide-y rounded-2xl border">
            {versions.map((v) => (
              <li key={v.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-medium">{v.version}</span>
                  <span className="text-muted-foreground text-sm">
                    {date(v.releasedAt)}
                  </span>
                  {v.isCurrent ? <Badge>{t("latest")}</Badge> : null}
                  {v.withdrawn ? (
                    <Badge variant="destructive">{t("withdrawnBadge")}</Badge>
                  ) : v.access === "not_included" ? (
                    <Badge variant="outline">{t("notIncludedBadge")}</Badge>
                  ) : null}
                  {v.downloaded ? (
                    <span className="text-muted-foreground text-sm">
                      · {t("youDownloaded")}
                    </span>
                  ) : null}
                </div>
                {v.changelogMd ? (
                  <CreatorMarkdown className="text-sm">
                    {v.changelogMd}
                  </CreatorMarkdown>
                ) : null}
                {v.access === "ok" && v.id !== version?.id ? (
                  <DownloadButton
                    artifactId={item.artifactId}
                    version={v.version}
                    variant="outline"
                    label={t("downloadVersion", { version: v.version })}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="grid grid-cols-[2rem_1fr] gap-3">
      <span
        aria-hidden
        className="bg-primary text-primary-foreground grid size-8 place-items-center rounded-full text-sm font-semibold"
      >
        {n}
      </span>
      <div className="min-w-0 space-y-2 text-sm">
        <h3 className="text-base font-semibold">{title}</h3>
        {children}
      </div>
    </li>
  );
}

function Fingerprint({
  version,
  t,
}: {
  version: LibraryVersion;
  t: Awaited<ReturnType<typeof getTranslations<"guide">>>;
}) {
  return (
    <details className="rounded-xl border p-3">
      <summary className="flex cursor-pointer items-center gap-2 font-medium">
        <ShieldCheckIcon aria-hidden className="size-4" />
        {t("fingerprintTitle")}
      </summary>
      <div className="mt-2 space-y-2">
        <p>{t("fingerprintText")}</p>
        <div className="flex items-start gap-2">
          <code className="bg-muted min-w-0 flex-1 rounded-lg p-2 text-xs break-all">
            {version.sha256}
          </code>
          <CopyText label="SHA-256" text={version.sha256} />
        </div>
        <p className="text-muted-foreground">{t("fingerprintHow")}</p>
      </div>
    </details>
  );
}
