import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { TicketStatusBadge } from "@/components/support/ticket-status";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/supabase/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard/soporte">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "support",
  });
  return { title: t("creatorTitle"), robots: { index: false } };
}

/** Casos que soporte comparte con el creador (VEN-06). */
export default async function CreatorSupportPage() {
  const t = await getTranslations("support");
  return (
    <PageShell>
      <div className="mb-8 space-y-2">
        <h1 className="text-4xl font-semibold">{t("creatorTitle")}</h1>
        <p className="text-muted-foreground">{t("creatorLead")}</p>
      </div>
      <Suspense fallback={<PageSkeleton />}>
        <List />
      </Suspense>
    </PageShell>
  );
}

async function List() {
  await requireUser("/dashboard/soporte", ["creator", "admin"]);
  const [t, format, supabase] = await Promise.all([
    getTranslations("support"),
    getFormatter(),
    createClient(),
  ]);
  const { data } = supabase
    ? await supabase.rpc("creator_tickets")
    : { data: null };
  const tickets = data ?? [];
  if (tickets.length === 0) return <EmptyState title={t("creatorEmpty")} />;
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
                {ticket.artifact_title}
                {ticket.creator_due_at
                  ? ` · ${t("creatorDue", {
                      date: format.dateTime(new Date(ticket.creator_due_at), {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }),
                    })}`
                  : ""}
              </span>
            </span>
            <TicketStatusBadge status={ticket.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
