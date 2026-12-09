import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { TicketStatusBadge } from "@/components/support/ticket-status";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/lib/i18n/locale";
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
