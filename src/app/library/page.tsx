import {
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  SparklesIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { CreatorMarkdown } from "@/components/marketplace/markdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LICENSE_LABELS } from "@/lib/catalog/filters";
import { DOWNLOAD_ERRORS } from "@/lib/library/download";
import {
  getMyLibrary,
  hasNewVersion,
  type LibraryItem,
} from "@/lib/library/queries";
import { requireUser } from "@/lib/supabase/session";
import { downloadArtifact } from "./actions";

export const metadata: Metadata = {
  title: "Mi biblioteca",
  robots: { index: false },
};

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" });

function fileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("es-ES", { maximumFractionDigits: 1 })} MB`;
}

export default function LibraryPage({ searchParams }: PageProps<"/library">) {
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">Mi biblioteca</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Library searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Library({
  searchParams,
}: Pick<PageProps<"/library">, "searchParams">) {
  await requireUser("/library");
  const { error } = await searchParams;
  const items = await getMyLibrary();
  const message =
    typeof error === "string" && error in DOWNLOAD_ERRORS
      ? DOWNLOAD_ERRORS[error as keyof typeof DOWNLOAD_ERRORS]
      : null;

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
          title="Tu biblioteca está vacía"
          description="Los artefactos que consigas o compres aparecerán aquí, listos para descargar."
          action={
            <Button asChild>
              <Link href="/explore">Explorar artefactos</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <LibraryCard key={item.artifactId} item={item} />
          ))}
        </ul>
      )}
    </div>
  );
}

function LibraryCard({ item }: { item: LibraryItem }) {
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
                  Versión nueva
                </Badge>
              ) : null}
            </div>
            <p className="text-muted-foreground text-sm">
              por {item.creatorName} · {LICENSE_LABELS[item.license]} · desde el{" "}
              {date.format(new Date(item.grantedAt))}
            </p>
          </div>

          {item.currentVersion ? (
            <p className="text-sm">
              Versión <span className="font-mono">{item.currentVersion}</span>
              {item.fileSize ? (
                <span className="text-muted-foreground">
                  {" "}
                  · {fileSize(item.fileSize)}
                </span>
              ) : null}
              {fresh && item.lastDownloadedVersion ? (
                <span className="text-muted-foreground">
                  {" "}
                  · descargaste la{" "}
                  <span className="font-mono">
                    {item.lastDownloadedVersion}
                  </span>
                </span>
              ) : null}
            </p>
          ) : (
            <p className="text-muted-foreground text-sm">
              Ahora mismo no hay ninguna versión para descargar.
            </p>
          )}
          {item.archived ? (
            <p className="text-muted-foreground text-sm">
              El creador lo ha retirado de la venta. Lo conservas para siempre.
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {item.currentVersion ? (
              <form action={downloadArtifact}>
                <input
                  type="hidden"
                  name="artifactId"
                  value={item.artifactId}
                />
                <Button type="submit">
                  <DownloadIcon aria-hidden />
                  Descargar
                </Button>
              </form>
            ) : null}
            <Button asChild variant="outline">
              <a href={`/library/licencia/${item.artifactId}`} download>
                <FileTextIcon aria-hidden />
                Licencia (PDF)
              </a>
            </Button>
            {item.claudeShareUrl ? (
              <Button asChild variant="outline">
                <a
                  href={item.claudeShareUrl}
                  target="_blank"
                  rel="nofollow ugc noopener noreferrer"
                >
                  Versión publicada por el creador
                  <ExternalLinkIcon aria-hidden />
                </a>
              </Button>
            ) : null}
            {item.orderId ? (
              <Button asChild variant="ghost">
                <Link href={`/pedidos/${item.orderId}`}>Ver pedido</Link>
              </Button>
            ) : null}
          </div>

          {item.instructionsMd || (fresh && item.changelogMd) ? (
            <details className="group rounded-xl border p-4">
              <summary className="cursor-pointer text-sm font-medium">
                {fresh && item.changelogMd
                  ? "Novedades e instrucciones"
                  : "Instrucciones"}
              </summary>
              <div className="mt-3 space-y-4">
                {fresh && item.changelogMd ? (
                  <section className="space-y-1">
                    <h3 className="text-sm font-semibold">
                      Novedades de la {item.currentVersion}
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
