import { CheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { SubmitButton } from "@/components/ui/submit-button";
import { Link } from "@/i18n/navigation";
import { localePath } from "@/lib/i18n/redirect";
import { formatBps } from "@/lib/fees";
import { getPublicFees } from "@/lib/growth/queries";
import { intlLocale, toLocale } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/supabase/session";
import { acceptCreatorAgreement } from "./actions";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/onboarding/creador">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "creatorOnboarding",
  });
  return { title: t("title"), robots: { index: false } };
}

const POINTS = ["point1", "point2", "point3"] as const;
const RULES = ["rule1", "rule2", "rule3"] as const;

export default function BecomeCreatorPage({
  params,
  searchParams,
}: PageProps<"/[locale]/onboarding/creador">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <BecomeCreator params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function BecomeCreator({
  params,
  searchParams,
}: PageProps<"/[locale]/onboarding/creador">) {
  const user = await requireUser("/onboarding/creador");
  if (user.role === "admin" || user.creatorAgreementAccepted) {
    redirect((await localePath())("/dashboard"));
  }
  const supabase = await createClient();
  const [{ locale }, { error }, fees, gate] = await Promise.all([
    params,
    searchParams,
    getPublicFees(),
    supabase?.rpc("my_creator_gate"),
  ]);
  // Piloto cerrado (TST-05). Quien ya era creador solo acepta el acuerdo.
  const inviteOnly = user.role === "buyer" && gate?.data === false;
  const lang = toLocale(locale);
  const numberLocale = intlLocale(lang);
  const [t, tSite] = await Promise.all([
    getTranslations({ locale: lang, namespace: "creatorOnboarding" }),
    getTranslations({ locale: lang, namespace: "site" }),
  ]);

  return (
    <section className="mx-auto max-w-xl space-y-8">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold">{tSite("creatorTagline")}</h1>
        <p className="text-muted-foreground text-lg">{t("lead")}</p>
      </div>
      <ul className="space-y-3">
        {POINTS.map((key) => (
          <li key={key} className="flex gap-3">
            <CheckIcon
              className="text-link mt-0.5 size-5 shrink-0"
              strokeWidth={1.5}
              aria-hidden
            />
            <span>{t(key)}</span>
          </li>
        ))}
      </ul>
      {inviteOnly ? (
        <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
          {t.rich("inviteOnly", {
            link: (chunks) => (
              <Link href="/waitlist" className="text-link underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
      ) : null}
      <form
        action={acceptCreatorAgreement}
        className="space-y-6"
        hidden={inviteOnly}
      >
        <section
          aria-labelledby="acuerdo-title"
          className="bg-card space-y-3 rounded-2xl border p-6"
        >
          <h2 id="acuerdo-title" className="text-xl font-semibold">
            {t("agreementTitle")}
          </h2>
          <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-sm">
            {RULES.map((key) => (
              <li key={key}>{t(key)}</li>
            ))}
            {fees ? (
              <li>
                {t("fee", { fee: formatBps(fees.default, numberLocale) })}
                {fees.foundingLimit > 0
                  ? ` ${t("founding", {
                      limit: fees.foundingLimit,
                      fee: formatBps(fees.founding, numberLocale),
                      days: fees.foundingDays,
                    })}`
                  : null}
              </li>
            ) : null}
          </ul>
          <p className="text-muted-foreground text-xs">
            {t.rich("summary", {
              link: (chunks) => (
                <Link
                  href="/legal/acuerdo-creador"
                  target="_blank"
                  className="text-link underline"
                >
                  {chunks}
                </Link>
              ),
            })}
          </p>
          <label className="flex items-start gap-3 pt-2">
            <input
              type="checkbox"
              name="agreement"
              required
              className="accent-primary mt-1 size-4"
            />
            <span className="text-sm font-medium">{t("accept")}</span>
          </label>
        </section>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error === "agreement" ? t("errorAgreement") : t("errorGeneric")}
          </p>
        ) : null}
        <SubmitButton variant="signal" size="lg">
          {user.role === "buyer" ? t("submitBuyer") : t("submit")}
        </SubmitButton>
      </form>
    </section>
  );
}
