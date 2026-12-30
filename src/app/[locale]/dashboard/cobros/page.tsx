import { CheckCircle2Icon, CircleDashedIcon } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { SubmitButton } from "@/components/ui/submit-button";
import { getLedgerSummary, getPayoutStatus } from "@/lib/creator/queries";
import { formatBps } from "@/lib/fees";
import { formatSignedPrice } from "@/lib/format";
import { intlLocale, toLocale } from "@/lib/i18n/locale";
import { getStripe } from "@/lib/stripe/client";
import { readStripeAccountId, syncStripeAccount } from "@/lib/stripe/connect";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/session";
import { openStripeDashboard, startPayoutOnboarding } from "./actions";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/cobros">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "dashboardPayouts",
  });
  return { title: t("title"), robots: { index: false } };
}

type T = Awaited<ReturnType<typeof getTranslations<"dashboardPayouts">>>;

export default async function PayoutsPage({
  searchParams,
}: PageProps<"/[locale]/dashboard/cobros">) {
  const t = await getTranslations("dashboardPayouts");
  return (
    <PageShell>
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="space-y-2">
          <p className="text-muted-foreground text-sm">
            <Link
              href="/dashboard"
              className="underline-offset-4 hover:underline"
            >
              {t("back")}
            </Link>
          </p>
          <h1 className="text-4xl font-semibold">{t("title")}</h1>
          <p className="text-muted-foreground">{t("lead")}</p>
        </header>
        <Suspense fallback={<PageSkeleton />}>
          <Payouts searchParams={searchParams} />
        </Suspense>
      </div>
    </PageShell>
  );
}

async function Payouts({
  searchParams,
}: Pick<PageProps<"/[locale]/dashboard/cobros">, "searchParams">) {
  const user = await requireUser("/dashboard/cobros", ["creator", "admin"]);
  const params = await searchParams;
  const stripe = getStripe();
  const db = createAdminClient();

  // Al volver de Stripe, se copia el estado de la cuenta sin esperar al webhook.
  if (params.vuelta === "1" && stripe && db) {
    try {
      const accountId = await readStripeAccountId(db, user.id);
      if (accountId) await syncStripeAccount(db, stripe, accountId);
    } catch (e) {
      console.error("Sincronizar cobros", e instanceof Error ? e.message : e);
    }
  }
  const [status, ledger] = await Promise.all([
    getPayoutStatus(),
    getLedgerSummary(),
  ]);
  const [t, locale] = await Promise.all([
    getTranslations("dashboardPayouts"),
    getLocale(),
  ]);
  const nf = intlLocale(toLocale(locale));
  const fee = status ? formatBps(status.feeBps, nf) : null;

  if (!stripe || !db) {
    return (
      <section className="bg-card space-y-3 rounded-2xl border p-5">
        <h2 className="text-xl font-semibold">{t("soonTitle")}</h2>
        <p className="text-muted-foreground text-sm">{t("soonLead")}</p>
        {fee ? <p className="text-sm">{t("currentFee", { fee })}</p> : null}
      </section>
    );
  }

  const steps = [
    {
      done: status?.hasAccount ?? false,
      text: t("steps.account"),
    },
    {
      done: status?.chargesEnabled ?? false,
      text: t("steps.charges"),
    },
    {
      done: status?.payoutsEnabled ?? false,
      text: t("steps.payouts"),
    },
  ];

  return (
    <div className="space-y-6">
      {params.error ? (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
        >
          {t("error")}
        </p>
      ) : null}
      {params.reintentar ? (
        <p role="status" className="bg-muted rounded-2xl border p-4 text-sm">
          {t("retry")}
        </p>
      ) : null}

      {ledger && ledger.salesNetCents > 0 ? (
        <Balance ledger={ledger} t={t} nf={nf} />
      ) : null}

      <ol className="bg-card divide-y rounded-2xl border">
        {steps.map((s) => (
          <li key={s.text} className="flex items-center gap-3 p-4">
            {s.done ? (
              <CheckCircle2Icon
                className="text-link size-5 shrink-0"
                aria-hidden
              />
            ) : (
              <CircleDashedIcon
                className="text-muted-foreground size-5 shrink-0"
                aria-hidden
              />
            )}
            <span className={s.done ? "" : "text-muted-foreground"}>
              {s.text}
              <span className="sr-only">
                {s.done ? t("steps.done") : t("steps.pending")}
              </span>
            </span>
          </li>
        ))}
      </ol>

      {fee ? (
        <p className="text-muted-foreground text-sm">{t("fee", { fee })}</p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {!status?.chargesEnabled ? (
          <form action={startPayoutOnboarding}>
            <SubmitButton size="lg">
              {status?.hasAccount ? t("continue") : t("start")}
            </SubmitButton>
          </form>
        ) : null}
        {status?.chargesEnabled ? (
          <form action={openStripeDashboard}>
            <SubmitButton size="lg" variant="outline">
              {t("open")}
            </SubmitButton>
          </form>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Saldo según el libro contable (PAY-04): lo que te corresponde de tus ventas,
 * lo transferido y lo devuelto. Las fechas de llegada al banco las fija Stripe
 * y se consultan en tu panel de Stripe: aquí no se prometen.
 */
function Balance({
  ledger,
  t,
  nf,
}: {
  ledger: NonNullable<Awaited<ReturnType<typeof getLedgerSummary>>>;
  t: T;
  nf: string;
}) {
  const rows = [
    { label: t("balance.sales"), cents: ledger.salesNetCents },
    { label: t("balance.transferred"), cents: -ledger.transferredCents },
    { label: t("balance.refunded"), cents: -ledger.refundedCents },
    { label: t("balance.recovered"), cents: ledger.recoveredCents },
    { label: t("balance.adjustments"), cents: ledger.adjustmentsCents },
  ].filter((r) => r.cents !== 0);
  return (
    <section className="bg-card space-y-3 rounded-2xl border p-5">
      <h2 className="text-xl font-semibold">{t("balance.title")}</h2>
      <dl className="divide-y text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-4 py-2">
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd className="font-mono">
              {formatSignedPrice(r.cents, "EUR", nf)}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 py-2 font-medium">
          <dt>{t("balance.pending")}</dt>
          <dd className="font-mono">
            {formatSignedPrice(ledger.balanceCents, "EUR", nf)}
          </dd>
        </div>
      </dl>
      <p className="text-muted-foreground text-sm">
        {ledger.balanceCents < 0
          ? t("balance.negative")
          : t("balance.positive")}
      </p>
    </section>
  );
}
