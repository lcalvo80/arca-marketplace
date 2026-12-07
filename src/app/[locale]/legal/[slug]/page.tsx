import { toLocale } from "@/lib/i18n/locale";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { ConsentSettings } from "@/components/legal/cookie-consent";
import { LegalMarkdown } from "@/components/legal/legal-markdown";
import { getLegalDoc, LEGAL_DOCS } from "@/lib/legal/documents";
import { localizedAlternates } from "@/lib/i18n/metadata";

export function generateStaticParams() {
  return LEGAL_DOCS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/legal/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "legal",
  });
  const doc = getLegalDoc(slug);
  if (!doc) return { title: t("notFound") };
  return {
    title: doc.title,
    description: doc.summary,
    alternates: localizedAlternates(locale, `/legal/${doc.slug}`),
    // Borradores: fuera de los buscadores hasta la revisión legal.
    robots: { index: false },
  };
}

export default async function LegalPage({
  params,
}: PageProps<"/[locale]/legal/[slug]">) {
  const { locale, slug } = await params;
  const doc = getLegalDoc(slug);
  if (!doc) notFound();
  const t = await getTranslations("legal");
  const format = await getFormatter();
  return (
    <PageShell>
      {/* Los textos legales solo existen en español (borradores). */}
      <article lang="es" className="mx-auto max-w-3xl space-y-6">
        {locale !== "es" ? (
          <p
            role="note"
            lang={locale}
            className="bg-muted rounded-2xl border p-4 text-sm"
          >
            {t("spanishOnly")}
          </p>
        ) : null}
        <p
          role="note"
          lang={locale}
          className="border-warning/50 bg-warning/10 rounded-2xl border p-4 text-sm font-medium"
        >
          {t("draft")}
        </p>
        <header className="space-y-2">
          <h1 className="text-4xl font-semibold">{doc.title}</h1>
          <p className="text-muted-foreground text-sm">
            {t("updated", {
              date: format.dateTime(new Date(doc.updated), {
                dateStyle: "long",
              }),
            })}
          </p>
        </header>
        <LegalMarkdown>{doc.body}</LegalMarkdown>
        {doc.slug === "cookies" ? <ConsentSettings /> : null}
        <nav aria-label={t("others")} className="border-t pt-6">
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
