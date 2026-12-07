import {
  BadgeCheckIcon,
  CoinsIcon,
  RefreshCwIcon,
  RocketIcon,
  ShieldCheckIcon,
  UploadIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { WaitlistForm } from "@/components/marketplace/waitlist-form";
import { Button } from "@/components/ui/button";
import { pickAttribution, withAttribution } from "@/lib/attribution";
import { formatBps } from "@/lib/fees";
import { getPublicFees } from "@/lib/growth/queries";
import { intlLocale, toLocale } from "@/lib/i18n/locale";
import { localizedAlternates } from "@/lib/i18n/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/creators">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "creators",
  });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: localizedAlternates(locale, "/creators"),
  };
}

const BENEFITS = [
  { icon: CoinsIcon, title: "b1Title", text: "b1Text" },
  { icon: ShieldCheckIcon, title: "b2Title", text: "b2Text" },
  { icon: RefreshCwIcon, title: "b3Title", text: "b3Text" },
  { icon: BadgeCheckIcon, title: "b4Title", text: "b4Text" },
] as const;

const STEPS = [
  { icon: UploadIcon, text: "s1" },
  { icon: ShieldCheckIcon, text: "s2" },
  { icon: RocketIcon, text: "s3" },
] as const;

async function Fees({ locale }: { locale: string }) {
  const fees = await getPublicFees();
  if (!fees) return null;
  const t = await getTranslations("creators");
  return (
    <section
      aria-labelledby="comision-title"
      className="space-y-3 rounded-2xl border p-6"
    >
      <h2 id="comision-title" className="text-2xl font-semibold">
        {t("fees")}
      </h2>
      <p>
        {t.rich("feesText", {
          fee: formatBps(fees.default, locale),
          strong: (chunks) => <strong>{chunks}</strong>,
        })}
      </p>
      {fees.foundingLimit > 0 ? (
        <p className="text-muted-foreground">
          {t("founding", {
            limit: fees.foundingLimit,
            fee: formatBps(fees.founding, locale),
            days: fees.foundingDays,
          })}
        </p>
      ) : null}
    </section>
  );
}

/** Botón de alta y lista de espera con la invitación (?ref=) de la URL. */
async function Join({
  searchParams,
}: Pick<PageProps<"/[locale]/creators">, "searchParams">) {
  const attribution = pickAttribution(await searchParams);
  const start = attribution.ref
    ? withAttribution("/onboarding/creador", { ref: attribution.ref })
    : "/onboarding/creador";
  const t = await getTranslations("creators");
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="space-y-3">
        <h2 className="text-2xl font-semibold">{t("startToday")}</h2>
        <p className="text-muted-foreground">{t("startText")}</p>
        <Button asChild variant="signal" size="lg">
          <Link href={start}>{t("startCta")}</Link>
        </Button>
      </div>
      <div className="space-y-3">
        <h2 className="text-2xl font-semibold">{t("notYet")}</h2>
        <p className="text-muted-foreground">{t("notYetText")}</p>
        <WaitlistForm
          source="creators"
          attribution={attribution}
          defaultRole="creator"
          tone="light"
        />
      </div>
    </div>
  );
}

export default async function CreatorsPage({
  params,
  searchParams,
}: PageProps<"/[locale]/creators">) {
  const { locale } = await params;
  const t = await getTranslations("creators");
  const site = await getTranslations("site");
  return (
    <PageShell>
      <div className="mx-auto max-w-4xl space-y-14 py-6 sm:py-12">
        <header className="space-y-4">
          <h1 className="text-4xl font-semibold sm:text-5xl">
            {site("creatorTagline")}
          </h1>
          <p className="text-muted-foreground max-w-2xl text-lg sm:text-xl">
            {t("lead")}
          </p>
        </header>

        <section aria-labelledby="ventajas-title" className="space-y-6">
          <h2 id="ventajas-title" className="sr-only">
            {t("benefits")}
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="space-y-2 rounded-2xl border p-6">
                <Icon
                  className="text-link size-6"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <h3 className="text-lg font-semibold">{t(title)}</h3>
                <p className="text-muted-foreground">{t(text)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="pasos-title" className="space-y-6">
          <h2 id="pasos-title" className="text-2xl font-semibold">
            {t("howItWorks")}
          </h2>
          <ol className="space-y-4">
            {STEPS.map(({ icon: Icon, text }, i) => (
              <li key={text} className="flex items-start gap-4">
                <span className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-full font-mono">
                  {i + 1}
                </span>
                <span className="flex items-center gap-2 pt-2">
                  <Icon
                    className="text-muted-foreground size-5"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  {t(text)}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <Suspense fallback={null}>
          <Fees locale={intlLocale(toLocale(locale))} />
        </Suspense>

        <Suspense fallback={null}>
          <Join searchParams={searchParams} />
        </Suspense>

        <p className="text-muted-foreground text-sm">
          {t.rich("agreement", {
            link: (chunks) => (
              <Link
                href="/legal/acuerdo-creador"
                className="text-link underline"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>
      </div>
    </PageShell>
  );
}
