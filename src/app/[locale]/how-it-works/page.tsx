import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/lib/i18n/locale";
import { localizedAlternates } from "@/lib/i18n/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/how-it-works">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "howItWorks",
  });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localizedAlternates(locale, "/how-it-works"),
  };
}

const BUYER_STEPS = ["b1", "b2", "b3", "b4"] as const;
const CREATOR_STEPS = ["c1", "c2", "c3", "c4"] as const;

function Steps({
  id,
  title,
  steps,
}: {
  id: string;
  title: string;
  steps: { title: string; text: string }[];
}) {
  return (
    <section aria-labelledby={id} className="space-y-6">
      <h2 id={id} className="text-2xl font-semibold">
        {title}
      </h2>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li
            key={s.title}
            className="bg-card space-y-2 rounded-2xl border p-5"
          >
            <p className="text-link font-mono text-sm">0{i + 1}</p>
            <h3 className="font-semibold">{s.title}</h3>
            <p className="text-muted-foreground text-sm">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Explica qué se compra y cómo se usa (PRO-01, POR-03, estrategia §04). */
export default async function HowItWorksPage() {
  const t = await getTranslations("howItWorks");
  const steps = (
    keys: readonly (
      (typeof BUYER_STEPS)[number] | (typeof CREATOR_STEPS)[number]
    )[],
  ) => keys.map((k) => ({ title: t(`${k}Title`), text: t(`${k}Text`) }));
  return (
    <PageShell>
      <div className="space-y-14">
        <header className="max-w-3xl space-y-4">
          <h1 className="text-4xl font-semibold sm:text-5xl">{t("title")}</h1>
          <p className="text-muted-foreground text-lg">{t("lead")}</p>
        </header>
        <Steps
          id="compradores"
          title={t("buyersTitle")}
          steps={steps(BUYER_STEPS)}
        />
        <Steps
          id="creadores"
          title={t("creatorsTitle")}
          steps={steps(CREATOR_STEPS)}
        />
        <section
          aria-labelledby="limites"
          className="bg-muted/50 space-y-2 rounded-2xl border p-6"
        >
          <h2 id="limites" className="font-semibold">
            {t("limitsTitle")}
          </h2>
          <p className="text-muted-foreground">{t("limits")}</p>
        </section>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/explore">{t("ctaExplore")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/creators">{t("ctaSell")}</Link>
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
