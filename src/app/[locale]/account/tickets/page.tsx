import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { TicketStatusBadge } from "@/components/support/ticket-status";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/lib/i18n/locale";
import { REPORT_REASONS, type ReportReason } from "@/lib/moderation/reports";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/supabase/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/account/tickets">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "support",
  });
  return { title: t("title"), robots: { index: false } };
}

/** Casos de la persona (SUP-03). */
export default async function TicketsPage() {
  const t = await getTranslations("support");
  return (
    <PageShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-4xl font-semibold">{t("title")}</h1>
          <p className="text-muted-foreground">{t("lead")}</p>
        </div>
        <Button asChild>
          <Link href="/account/tickets/nuevo">{t("newTicket")}</Link>
        </Button>
      </div>
      <Suspense fallback={<PageSkeleton />}>
        <List />
        <Reports />
      </Suspense>
    </PageShell>
  );
}

async function List() {
  await requireUser("/account/tickets");
  const [t, format, supabase] = await Promise.all([
    getTranslations("support"),
    getFormatter(),
    createClient(),
  ]);
  const { data } = supabase ? await supabase.rpc("my_tickets") : { data: null };
  const tickets = data ?? [];
  if (tickets.length === 0) return <EmptyState title={t("empty")} />;
  return (
    <ul className="divide-y rounded-2xl border">
      {tickets.map((ticket) => (
        <li key={ticket.id}>
          <Link
            href={`/account/tickets/${ticket.id}`}
            className="hover:bg-muted/50 flex flex-wrap items-center justify-between gap-3 px-5 py-4"
          >
            <span className="space-y-1">
              <span className="block font-medium">
                {t("number", { number: ticket.number })} · {ticket.subject}
              </span>
              <span className="text-muted-foreground block text-sm">
                {t(`categories.${ticket.category}`)}
                {ticket.artifact_title
                  ? ` · ${t("linkedTo", { title: ticket.artifact_title })}`
                  : ""}
                {" · "}
                {t("updated")}{" "}
                {format.dateTime(new Date(ticket.updated_at), {
                  dateStyle: "medium",
                })}
              </span>
            </span>
            <TicketStatusBadge status={ticket.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Denuncias enviadas con la cuenta (MOD-05): número, estado y decisión. */
async function Reports() {
  await requireUser("/account/tickets");
  const [t, format, supabase] = await Promise.all([
    getTranslations("report"),
    getFormatter(),
    createClient(),
  ]);
  const { data } = supabase ? await supabase.rpc("my_reports") : { data: null };
  const reports = data ?? [];
  if (reports.length === 0) return null;
  return (
    <section aria-labelledby="mis-denuncias" className="mt-12 space-y-4">
      <div className="space-y-1">
        <h2 id="mis-denuncias" className="text-2xl font-semibold">
          {t("mine")}
        </h2>
        <p className="text-muted-foreground">{t("mineLead")}</p>
      </div>
      <ul className="divide-y rounded-2xl border">
        {reports.map((r) => (
          <li key={r.id} className="space-y-1 px-5 py-4">
            <p className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-medium">
                {t("number", { number: r.number })} ·{" "}
                {r.artifact_title ?? t("deleted")}
              </span>
              <span className="rounded-full border px-3 py-0.5 text-sm">
                {t(`status.${r.status}`)}
              </span>
            </p>
            <p className="text-muted-foreground text-sm">
              {t(
                `reasons.${(REPORT_REASONS as readonly string[]).includes(r.reason) ? (r.reason as ReportReason) : "other"}`,
              )}{" "}
              ·{" "}
              {format.dateTime(new Date(r.created_at), { dateStyle: "medium" })}
            </p>
            {r.decision ? (
              <p className="text-sm whitespace-pre-line">{r.decision}</p>
            ) : null}
            {r.status === "dismissed" ? (
              <Link
                href={`/recurso/${r.id}`}
                className="text-link inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
              >
                {t("appeal")}
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
