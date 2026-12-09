import { toLocale } from "@/lib/i18n/locale";
import {
  AlertTriangleIcon,
  BookOpenIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  SparklesIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { CreatorMarkdown } from "@/components/marketplace/markdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DOWNLOAD_ERRORS } from "@/lib/library/download";
import {
  getMyLibrary,
  hasNewVersion,
  type LibraryItem,
} from "@/lib/library/queries";
import { requireUser } from "@/lib/supabase/session";
import { downloadArtifact } from "./actions";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/library">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "library",
  });
  return { title: t("title"), robots: { index: false } };
}

type Formatter = Awaited<ReturnType<typeof getFormatter>>;

function fileSize(bytes: number, format: Formatter): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${format.number(bytes / (1024 * 1024), { maximumFractionDigits: 1 })} MB`;
}

export default async function LibraryPage({
  searchParams,
}: PageProps<"/[locale]/library">) {
  const t = await getTranslations("library");
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">{t("title")}</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Library searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Library({
  searchParams,
}: Pick<PageProps<"/[locale]/library">, "searchParams">) {
  await requireUser("/library");
  const { error } = await searchParams;
  const items = await getMyLibrary();
  const t = await getTranslations("library");
  const errors = await getTranslations("downloadErrors");
  const licenses = await getTranslations("licenses");
  const format = await getFormatter();
  const message =
    typeof error === "string" && Object.hasOwn(DOWNLOAD_ERRORS, error)
      ? errors(error as keyof typeof DOWNLOAD_ERRORS)
      : null;
  const labels: CardLabels = {
    t,
    license: (l) => licenses(l),
    date: (iso) => format.dateTime(new Date(iso), { dateStyle: "medium" }),
    size: (bytes) => fileSize(bytes, format),
  };

  return (
    <div className="space-y-6">
      {message ? (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
        >
          {message}
        </p>
      ) : null}
      {items.length === 0 ? (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyText")}
          action={
            <Button asChild>
              <Link href="/explore">{t("explore")}</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <LibraryCard key={item.artifactId} item={item} labels={labels} />
          ))}
        </ul>
      )}
    </div>
  );
}

type CardLabels = {
  t: Awaited<ReturnType<typeof getTranslations<"library">>>;
  license: (license: LibraryItem["license"]) => string;
  date: (iso: string) => string;
  size: (bytes: number) => string;
};

function LibraryCard({
  item,
  labels: { t, license, date, size },
}: {
  item: LibraryItem;
  labels: CardLabels;
}) {
  const fresh = hasNewVersion(item);
  return (
    <li className="bg-card overflow-hidden rounded-2xl border">
      <div className="grid gap-5 p-5 sm:grid-cols-[10rem_1fr]">
        <div className="bg-muted relative aspect-[16/10] overflow-hidden rounded-xl border sm:aspect-[4/3]">
          {item.coverUrl ? (
            <Image
              src={item.coverUrl}
              alt=""
              fill
              sizes="(min-width: 640px) 10rem, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="bg-hero-grain size-full" />
          )}
        </div>
        <div className="min-w-0 space-y-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold">
                {item.archived ? (
                  item.title
                ) : (
                  <Link
                    href={`/a/${item.slug}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {item.title}
                  </Link>
                )}
              </h2>
              {fresh ? (
                <Badge>
                  <SparklesIcon aria-hidden />
                  {t("newVersion")}
                </Badge>
              ) : null}
            </div>
            <p className="text-muted-foreground text-sm">
              {t("meta", {
                creator: item.creatorName,
                license: license(item.license),
                date: date(item.grantedAt),
              })}
            </p>
          </div>

          {item.currentVersion ? (
            <p className="text-sm">
              {t("version")}{" "}
              <span className="font-mono">{item.currentVersion}</span>
              {item.fileSize ? (
                <span className="text-muted-foreground">
                  {" "}
                  · {size(item.fileSize)}
                </span>
              ) : null}
              {fresh && item.lastDownloadedVersion ? (
                <span className="text-muted-foreground">
                  {" "}
                  · {t("downloaded")}{" "}
                  <span className="font-mono">
                    {item.lastDownloadedVersion}
                  </span>
                </span>
              ) : null}
            </p>
          ) : (
            <p className="text-muted-foreground text-sm">{t("noVersion")}</p>
          )}
          {item.archived ? (
            <p className="text-muted-foreground text-sm">{t("archived")}</p>
          ) : null}
          {item.withdrawn ? (
            <p
              role="alert"
              className="text-destructive flex items-center gap-2 text-sm font-medium"
            >
              <AlertTriangleIcon aria-hidden className="size-4" />
              {t("withdrawnShort", { version: item.withdrawn.version })}
            </p>
          ) : null}
          {item.newerNotIncluded ? (
            <p className="text-muted-foreground text-sm">
              {t("newerNotIncludedShort")}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {item.currentVersion ? (
              <Button asChild variant="secondary">
                <Link href={`/library/${item.artifactId}`}>
                  <BookOpenIcon aria-hidden />
                  {t("guide")}
                </Link>
              </Button>
            ) : null}
            {item.currentVersion ? (
              <form action={downloadArtifact}>
                <input
                  type="hidden"
                  name="artifactId"
                  value={item.artifactId}
                />
                <Button type="submit">
                  <DownloadIcon aria-hidden />
                  {t("download")}
                </Button>
              </form>
            ) : null}
            <Button asChild variant="outline">
              <a href={`/library/licencia/${item.artifactId}`} download>
                <FileTextIcon aria-hidden />
                {t("license")}
              </a>
            </Button>
            {item.claudeShareUrl ? (
              <Button asChild variant="outline">
                <a
                  href={item.claudeShareUrl}
                  target="_blank"
                  rel="nofollow ugc noopener noreferrer"
                >
                  {t("creatorVersion")}
                  <ExternalLinkIcon aria-hidden />
                </a>
              </Button>
            ) : null}
            {item.orderId ? (
              <Button asChild variant="ghost">
                <Link href={`/pedidos/${item.orderId}`}>{t("viewOrder")}</Link>
              </Button>
            ) : null}
          </div>

          {item.instructionsMd || (fresh && item.changelogMd) ? (
            <details className="group rounded-xl border p-4">
              <summary className="cursor-pointer text-sm font-medium">
                {fresh && item.changelogMd
                  ? t("notesAndInstructions")
                  : t("instructions")}
              </summary>
              <div className="mt-3 space-y-4">
                {fresh && item.changelogMd ? (
                  <section className="space-y-1">
                    <h3 className="text-sm font-semibold">
                      {t("whatsNew", { version: item.currentVersion ?? "" })}
                    </h3>
                    <CreatorMarkdown className="text-sm">
                      {item.changelogMd}
                    </CreatorMarkdown>
                  </section>
                ) : null}
                {item.instructionsMd ? (
                  <CreatorMarkdown className="text-sm">
                    {item.instructionsMd}
                  </CreatorMarkdown>
                ) : null}
              </div>
            </details>
          ) : null}
        </div>
      </div>
    </li>
  );
}
