import { CheckCircle2Icon, CircleDashedIcon } from "lucide-react";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { getLedgerSummary, getPayoutStatus } from "@/lib/creator/queries";
import { formatBps } from "@/lib/fees";
import { formatSignedPrice } from "@/lib/format";
import { getStripe } from "@/lib/stripe/client";
import { readStripeAccountId, syncStripeAccount } from "@/lib/stripe/connect";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/supabase/session";
import { openStripeDashboard, startPayoutOnboarding } from "./actions";

export const metadata: Metadata = { title: "Cobros", robots: { index: false } };

export default function PayoutsPage({
  searchParams,
}: PageProps<"/[locale]/dashboard/cobros">) {
  return (
    <PageShell>
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="space-y-2">
          <p className="text-muted-foreground text-sm">
            <Link
              href="/dashboard"
              className="underline-offset-4 hover:underline"
            >
              ← Panel de creador
            </Link>
          </p>
          <h1 className="text-4xl font-semibold">Cobros</h1>
          <p className="text-muted-foreground">
            Recibes el dinero de tus ventas a través de Stripe, directamente en
            tu cuenta bancaria.
          </p>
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
  const fee = status ? formatBps(status.feeBps) : null;

  if (!stripe || !db) {
    return (
      <section className="bg-card space-y-3 rounded-2xl border p-5">
        <h2 className="text-xl font-semibold">Muy pronto</h2>
        <p className="text-muted-foreground text-sm">
          Los cobros aún no están abiertos en Arca. Cuando se activen, aquí
          podrás dar de alta tu cuenta en Stripe en unos minutos. Mientras tanto
          puedes publicar artefactos gratuitos y preparar los de pago.
        </p>
        {fee ? (
          <p className="text-sm">Tu comisión actual: {fee} por venta.</p>
        ) : null}
      </section>
    );
  }

  const steps = [
    {
      done: status?.hasAccount ?? false,
      text: "Cuenta de cobros creada en Stripe",
    },
    {
      done: status?.chargesEnabled ?? false,
      text: "Stripe ha verificado tus datos: ya puedes vender",
    },
    {
      done: status?.payoutsEnabled ?? false,
      text: "Transferencias a tu banco activas",
    },
  ];

  return (
    <div className="space-y-6">
      {params.error ? (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
        >
          No hemos podido conectar con Stripe. Inténtalo de nuevo en unos
          minutos.
        </p>
      ) : null}
      {params.reintentar ? (
        <p role="status" className="bg-muted rounded-2xl border p-4 text-sm">
          El enlace de Stripe caducó. Pulsa el botón para continuar donde lo
          dejaste.
        </p>
      ) : null}

      {ledger && ledger.salesNetCents > 0 ? <Balance ledger={ledger} /> : null}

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
                {s.done ? " (hecho)" : " (pendiente)"}
              </span>
            </span>
          </li>
        ))}
      </ol>

      {fee ? (
        <p className="text-muted-foreground text-sm">
          Comisión de Arca: {fee} sobre el precio sin IVA. El IVA lo declara e
          ingresa Arca; el resto es para ti.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {!status?.chargesEnabled ? (
          <form action={startPayoutOnboarding}>
            <Button type="submit" size="lg">
              {status?.hasAccount
                ? "Continuar el alta en Stripe"
                : "Dar de alta mis cobros"}
            </Button>
          </form>
        ) : null}
        {status?.chargesEnabled ? (
          <form action={openStripeDashboard}>
            <Button type="submit" size="lg" variant="outline">
              Abrir mi panel de Stripe
            </Button>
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
}: {
  ledger: NonNullable<Awaited<ReturnType<typeof getLedgerSummary>>>;
}) {
  const rows = [
    { label: "Tu parte de las ventas", cents: ledger.salesNetCents },
    {
      label: "Transferido a tu cuenta de Stripe",
      cents: -ledger.transferredCents,
    },
    { label: "Devoluciones y contracargos", cents: -ledger.refundedCents },
    { label: "Recuperado de transferencias", cents: ledger.recoveredCents },
    { label: "Ajustes", cents: ledger.adjustmentsCents },
  ].filter((r) => r.cents !== 0);
  return (
    <section className="bg-card space-y-3 rounded-2xl border p-5">
      <h2 className="text-xl font-semibold">Saldo de tus ventas</h2>
      <dl className="divide-y text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-4 py-2">
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd className="font-mono">{formatSignedPrice(r.cents)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 py-2 font-medium">
          <dt>Pendiente</dt>
          <dd className="font-mono">
            {formatSignedPrice(ledger.balanceCents)}
          </dd>
        </div>
      </dl>
      <p className="text-muted-foreground text-sm">
        {ledger.balanceCents < 0
          ? "Tienes un saldo negativo por una devolución o un contracargo de una venta ya transferida. Si tienes dudas, abre un caso de soporte."
          : "Cada venta se transfiere a tu cuenta de Stripe al cobrarse. Cuándo llega a tu banco lo decide Stripe: consúltalo en tu panel de Stripe."}
      </p>
    </section>
  );
}
