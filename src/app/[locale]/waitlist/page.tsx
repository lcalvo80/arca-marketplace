import { toLocale } from "@/lib/i18n/locale";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { WaitlistForm } from "@/components/marketplace/waitlist-form";
import { pickAttribution } from "@/lib/attribution";
import { getWaitlistCount } from "@/lib/growth/queries";
import { localizedAlternates } from "@/lib/i18n/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/waitlist">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "waitlist",
  });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localizedAlternates(locale, "/waitlist"),
  };
}

async function Counter() {
  const count = await getWaitlistCount();
  if (!count) return null;
  const t = await getTranslations("waitlist");
  const format = await getFormatter();
  return (
    <p className="text-muted-foreground" aria-live="polite">
      {t.rich("counter", {
        count: format.number(count),
        n: count,
        strong: (chunks) => (
          <strong className="text-foreground font-mono tabular-nums">
            {chunks}
          </strong>
        ),
      })}
    </p>
  );
}

/** Lee los UTM y el referido de la URL: por eso va dentro de <Suspense>. */
async function Form({
  searchParams,
}: Pick<PageProps<"/[locale]/waitlist">, "searchParams">) {
  const attribution = pickAttribution(await searchParams);
  return (
    <WaitlistForm source="waitlist" attribution={attribution} tone="light" />
  );
}

export default async function WaitlistPage({
  searchParams,
}: PageProps<"/[locale]/waitlist">) {
  const t = await getTranslations("waitlist");
  const site = await getTranslations("site");
  return (
    <PageShell>
      <section className="mx-auto max-w-2xl space-y-6 py-8 sm:py-16">
        <h1 className="text-4xl font-semibold sm:text-5xl">
          {site("tagline")}
        </h1>
        <p className="text-muted-foreground text-lg">{t("lead")}</p>
        <Suspense fallback={null}>
          <Counter />
        </Suspense>
        <Suspense fallback={<WaitlistForm source="waitlist" tone="light" />}>
          <Form searchParams={searchParams} />
        </Suspense>
        <p className="text-muted-foreground text-xs">
          {t.rich("privacy", {
            link: (chunks) => (
              <Link href="/legal/privacidad" className="text-link underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </section>
    </PageShell>
  );
}
