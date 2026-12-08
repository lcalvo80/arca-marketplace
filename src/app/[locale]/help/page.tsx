import { ChevronDownIcon } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageShell } from "@/components/layout/page-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/lib/i18n/locale";
import { localizedAlternates } from "@/lib/i18n/metadata";
import { faqJsonLd } from "@/lib/seo/json-ld";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/help">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "help",
  });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localizedAlternates(locale, "/help"),
  };
}

type Question = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

const SECTIONS: readonly {
  id: string;
  title: "buyingTitle" | "installTitle" | "refundsTitle" | "sellingTitle";
  questions: readonly Question[];
  link?: { href: string; label: "refundsLink" | "sellLink" };
}[] = [
  { id: "comprar", title: "buyingTitle", questions: [1, 2, 3] },
  { id: "instalar", title: "installTitle", questions: [4, 5] },
  {
    id: "devoluciones",
    title: "refundsTitle",
    questions: [6],
    link: { href: "/legal/reembolsos", label: "refundsLink" },
  },
  {
    id: "vender",
    title: "sellingTitle",
    questions: [7, 8],
    link: { href: "/how-it-works", label: "sellLink" },
  },
];

/** Centro de ayuda (SUP-02): preguntas frecuentes por tema y a dónde acudir. */
export default async function HelpPage() {
  const t = await getTranslations("help");
  const qa = (n: Question) => ({ question: t(`q${n}`), answer: t(`a${n}`) });
  return (
    <PageShell>
      <JsonLd data={faqJsonLd(SECTIONS.flatMap((s) => s.questions.map(qa)))} />
      <div className="mx-auto max-w-3xl space-y-12">
        <header className="space-y-4">
          <h1 className="text-4xl font-semibold sm:text-5xl">{t("title")}</h1>
          <p className="text-muted-foreground text-lg">{t("lead")}</p>
        </header>
        {SECTIONS.map((section) => (
          <section
            key={section.id}
            aria-labelledby={section.id}
            className="space-y-4"
          >
            <h2 id={section.id} className="text-2xl font-semibold">
              {t(section.title)}
            </h2>
            <div className="divide-y rounded-2xl border">
              {section.questions.map(qa).map((item) => (
                <details key={item.question} className="group px-5">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium">
                    {item.question}
                    <ChevronDownIcon
                      className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <p className="text-muted-foreground pb-4">{item.answer}</p>
                </details>
              ))}
            </div>
            {section.link ? (
              <p>
                <Link
                  href={section.link.href}
                  className="text-link inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
                >
                  {t(section.link.label)}
                </Link>
              </p>
            ) : null}
          </section>
        ))}
        <section
          aria-labelledby="contacto"
          className="bg-muted/50 space-y-3 rounded-2xl border p-6"
        >
          <h2 id="contacto" className="font-semibold">
            {t("contactTitle")}
          </h2>
          <p className="text-muted-foreground">{t("contactText")}</p>
          <p className="flex flex-wrap gap-x-6">
            <Link
              href="/pedidos"
              className="text-link inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
            >
              {t("ordersLink")}
            </Link>
            <Link
              href="/legal/aviso-legal"
              className="text-link inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
            >
              {t("legalLink")}
            </Link>
          </p>
        </section>
      </div>
    </PageShell>
  );
}
