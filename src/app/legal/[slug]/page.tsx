import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { ConsentSettings } from "@/components/legal/cookie-consent";
import { LegalMarkdown } from "@/components/legal/legal-markdown";
import { getLegalDoc, LEGAL_DOCS } from "@/lib/legal/documents";

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "long" });

export function generateStaticParams() {
  return LEGAL_DOCS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/legal/[slug]">): Promise<Metadata> {
  const doc = getLegalDoc((await params).slug);
  if (!doc) return { title: "Página no encontrada" };
  return {
    title: doc.title,
    description: doc.summary,
    alternates: { canonical: `/legal/${doc.slug}` },
    // Borradores: fuera de los buscadores hasta la revisión legal.
    robots: { index: false },
  };
}

export default async function LegalPage({
  params,
}: PageProps<"/legal/[slug]">) {
  const doc = getLegalDoc((await params).slug);
  if (!doc) notFound();
  return (
    <PageShell>
      <article className="mx-auto max-w-3xl space-y-6">
        <p
          role="note"
          className="border-warning/50 bg-warning/10 rounded-2xl border p-4 text-sm font-medium"
        >
          Borrador — revisar con abogado. Este texto aún no es definitivo.
        </p>
        <header className="space-y-2">
          <h1 className="text-4xl font-semibold">{doc.title}</h1>
          <p className="text-muted-foreground text-sm">
            Última actualización: {date.format(new Date(doc.updated))}
          </p>
        </header>
        <LegalMarkdown>{doc.body}</LegalMarkdown>
        {doc.slug === "cookies" ? <ConsentSettings /> : null}
        <nav aria-label="Otros textos legales" className="border-t pt-6">
          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {LEGAL_DOCS.filter((d) => d.slug !== doc.slug).map((d) => (
              <li key={d.slug}>
                <Link
                  href={`/legal/${d.slug}`}
                  className="text-link underline-offset-4 hover:underline"
                >
                  {d.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </article>
    </PageShell>
  );
}
