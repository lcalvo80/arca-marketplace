import { DownloadIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CopyText } from "@/components/dashboard/copy-text";
import {
  LinkBuilder,
  type BuilderTarget,
} from "@/components/dashboard/link-builder";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { getMyArtifacts } from "@/lib/creator/queries";
import {
  BADGE_PATH,
  badgeSnippets,
  profileTexts,
} from "@/lib/growth/creator-links";
import { requireUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Promoción",
  robots: { index: false },
};

/** Kit de promoción del creador (V14; GTM-03): enlaces con UTM, perfil e insignia. */
export default function PromotionPage() {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Promotion />
      </Suspense>
    </PageShell>
  );
}

function Snippet({ label, text }: { label: string; text: string }) {
  return (
    <div className="space-y-2 rounded-2xl border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{label}</h3>
        <CopyText label={label} text={text} />
      </div>
      <p className="bg-muted rounded-lg p-3 font-mono text-sm break-words whitespace-pre-line">
        {text}
      </p>
    </div>
  );
}

async function Promotion() {
  const user = await requireUser("/dashboard/promocion", ["creator", "admin"]);
  const artifacts = await getMyArtifacts();
  const published = artifacts.filter((a) => a.status === "approved");
  const site = siteConfig.url;
  const targets: BuilderTarget[] = [
    {
      value: "perfil",
      label: "Mi perfil",
      target: { kind: "profile", username: user.username },
    },
    ...published.map((a) => ({
      value: `a:${a.slug}`,
      label: a.title,
      target: { kind: "artifact", slug: a.slug } as const,
    })),
  ];
  const texts = profileTexts({
    siteUrl: site,
    username: user.username,
    published: published.length,
  });
  const badge = badgeSnippets({ siteUrl: site, username: user.username });
  const profileImage = `/c/${encodeURIComponent(user.username)}/opengraph-image`;

  return (
    <div className="space-y-12">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold">Promoción</h1>
        <p className="text-muted-foreground max-w-2xl text-lg">
          Enlaces, textos e insignia para dar a conocer tu perfil y tus
          productos. Cada enlace indica en qué canal lo compartiste, así sabes
          de dónde llegan las visitas.
        </p>
      </header>

      <section aria-labelledby="enlaces-title" className="space-y-4">
        <div className="space-y-1">
          <h2 id="enlaces-title" className="text-2xl font-semibold">
            Enlaces para compartir
          </h2>
          <p className="text-muted-foreground">
            Usa un enlace distinto en cada sitio. No guarda cookies: solo añade
            al enlace el canal y la campaña.
          </p>
        </div>
        <LinkBuilder siteUrl={site} targets={targets} />
        {published.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Cuando se publique tu primer producto, podrás crear enlaces para él
            aquí. Cada producto publicado tiene además su{" "}
            <strong>kit de lanzamiento</strong> con imágenes, en el panel.
          </p>
        ) : null}
      </section>

      <section aria-labelledby="perfil-title" className="space-y-4">
        <h2 id="perfil-title" className="text-2xl font-semibold">
          Tu perfil
        </h2>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-3 rounded-2xl border p-4">
            {/* Imagen generada al vuelo: no pasa por next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profileImage}
              alt={`Tarjeta del perfil de ${user.displayName ?? user.username} en Arca`}
              loading="lazy"
              className="bg-muted w-full rounded-lg border"
            />
            <p className="text-muted-foreground text-sm">
              Tarjeta de tu perfil (1200 × 630). Es la que ven las redes al
              pegar el enlace.
            </p>
            <Button asChild variant="outline" size="sm">
              <a href={profileImage} download={`arca-${user.username}.png`}>
                <DownloadIcon aria-hidden /> Descargar PNG
              </a>
            </Button>
          </div>
          <div className="space-y-4">
            <Snippet label="Post para X" text={texts.x} />
            <Snippet label="Post para LinkedIn" text={texts.linkedin} />
          </div>
        </div>
      </section>

      <section aria-labelledby="insignia-title" className="space-y-4">
        <div className="space-y-1">
          <h2 id="insignia-title" className="text-2xl font-semibold">
            Insignia «Disponible en Arca»
          </h2>
          <p className="text-muted-foreground">
            Para tu web, tu blog o el README de un repositorio. Enlaza a tu
            perfil.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BADGE_PATH}
          alt="Disponible en Arca"
          width={180}
          height={48}
        />
        <Snippet label="HTML" text={badge.html} />
        <Snippet label="Markdown" text={badge.markdown} />
        <p className="text-muted-foreground text-sm">
          Usa la insignia tal cual, sin cambiar colores ni texto. Arca no está
          afiliada ni respaldada por Anthropic: no presentes tus productos como
          oficiales de Claude.
        </p>
      </section>

      <p>
        <Link
          href="/dashboard"
          className="text-link inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
        >
          Volver al panel
        </Link>
      </p>
    </div>
  );
}
