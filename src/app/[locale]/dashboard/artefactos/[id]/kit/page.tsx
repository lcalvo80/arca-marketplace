import { DownloadIcon } from "lucide-react";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getMyArtifact } from "@/lib/creator/queries";
import { KIT_FORMATS, launchTexts } from "@/lib/growth/launch-kit";
import { requireUser } from "@/lib/supabase/session";
import { CopyText } from "@/components/dashboard/copy-text";

export const metadata: Metadata = {
  title: "Kit de lanzamiento",
  robots: { index: false },
};

export default function KitPage({
  params,
}: PageProps<"/[locale]/dashboard/artefactos/[id]/kit">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Kit params={params} />
      </Suspense>
    </PageShell>
  );
}

async function Kit({
  params,
}: Pick<PageProps<"/[locale]/dashboard/artefactos/[id]/kit">, "params">) {
  const { id } = await params;
  await requireUser(`/dashboard/artefactos/${id}/kit`, ["creator", "admin"]);
  const a = await getMyArtifact(id);
  if (!a) notFound();
  if (a.status !== "approved")
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-3xl font-semibold">Kit de lanzamiento</h1>
        <p className="text-muted-foreground">
          El kit estará disponible cuando «{a.title}» esté publicado.
        </p>
        <Button asChild variant="outline">
          <Link href="/dashboard">Volver al panel</Link>
        </Button>
      </div>
    );

  const texts = launchTexts({
    title: a.title,
    tagline: a.tagline,
    slug: a.slug,
    priceCents: a.priceCents,
    currency: a.currency,
    siteUrl: siteConfig.url,
  });

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold">Kit de lanzamiento</h1>
        <p className="text-muted-foreground text-lg">
          Imágenes y textos para anunciar «{a.title}» en redes. Los enlaces
          llevan UTM para que veas de dónde llegan las visitas.
        </p>
      </header>

      <section aria-labelledby="imagenes-title" className="space-y-4">
        <h2 id="imagenes-title" className="text-2xl font-semibold">
          Imágenes
        </h2>
        <ul className="grid gap-6 md:grid-cols-3">
          {KIT_FORMATS.map(({ format, label, hint }) => {
            const src = `/a/${a.slug}/kit/${format}`;
            return (
              <li key={format} className="space-y-3 rounded-2xl border p-4">
                {/* Imagen generada al vuelo: no pasa por next/image. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`Imagen ${label} de ${a.title}`}
                  loading="lazy"
                  className="bg-muted w-full rounded-lg border"
                />
                <p className="font-medium">{label}</p>
                <p className="text-muted-foreground text-sm">{hint}</p>
                <Button asChild variant="outline" size="sm">
                  <a href={`${src}?descargar=1`} download>
                    <DownloadIcon aria-hidden /> Descargar PNG
                  </a>
                </Button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="textos-title" className="space-y-4">
        <h2 id="textos-title" className="text-2xl font-semibold">
          Textos
        </h2>
        {(
          [
            ["Post para X", texts.x],
            ["Post para LinkedIn", texts.linkedin],
          ] as const
        ).map(([label, text]) => (
          <div key={label} className="space-y-2 rounded-2xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold">{label}</h3>
              <CopyText label={label} text={text} />
            </div>
            <p className="bg-muted rounded-lg p-3 font-mono text-sm break-words whitespace-pre-line">
              {text}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
