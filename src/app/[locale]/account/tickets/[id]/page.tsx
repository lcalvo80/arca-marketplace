import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { ManageTicketForm, ReplyForm } from "@/components/support/ticket-forms";
import { TicketStatusBadge } from "@/components/support/ticket-status";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { toLocale } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/supabase/session";
import { PRIORITY_LABEL, parseMessages } from "@/lib/support/tickets";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/account/tickets/[id]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "support",
  });
  return { title: t("title"), robots: { index: false } };
}

/**
 * Hilo de un caso (SUP-03). Lo abren quien pidió ayuda, el creador si soporte
 * se lo compartió (sin datos del cliente) y soporte, que ve además las notas
 * internas y los controles del caso. La base de datos decide qué ve cada uno.
 */
export default function TicketPage({
  params,
  searchParams,
}: PageProps<"/[locale]/account/tickets/[id]">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Ticket params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Ticket({
  params,
  searchParams,
}: Pick<
  PageProps<"/[locale]/account/tickets/[id]">,
  "params" | "searchParams"
>) {
  const { id } = await params;
  await requireUser(`/account/tickets/${id}`);
  const [t, format, supabase, sp] = await Promise.all([
    getTranslations("support"),
    getFormatter(),
    createClient(),
    searchParams,
  ]);
  if (!supabase || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: ticket } = await supabase
    .rpc("ticket_detail", { target: id })
    .maybeSingle();
  if (!ticket) notFound();
  const messages = parseMessages(ticket.messages);
  const support = ticket.viewer === "support";
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" });
  const back =
    ticket.viewer === "creator"
      ? "/dashboard/soporte"
      : support
        ? "/admin/soporte"
        : "/account/tickets";

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <p>
        <Link
          href={back}
          className="text-link inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
        >
          {t("back")}
        </Link>
      </p>
      {sp.nuevo ? (
        <p role="status" className="bg-card rounded-2xl border p-4 text-sm">
          {t("created")}
        </p>
      ) : null}
      <header className="space-y-3">
        <p className="text-muted-foreground text-sm">
          {t("number", { number: ticket.number })} ·{" "}
          {t(`categories.${ticket.category}`)}
        </p>
        <h1 className="text-3xl font-semibold">{ticket.subject}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <TicketStatusBadge status={ticket.status} />
          {support ? (
            <Badge variant="outline">
              Prioridad {PRIORITY_LABEL[ticket.priority].toLowerCase()}
            </Badge>
          ) : null}
          {ticket.artifact_slug ? (
            <Link
              href={`/a/${ticket.artifact_slug}`}
              className="text-link underline-offset-4 hover:underline"
            >
              {ticket.artifact_title}
              {ticket.version ? ` ${ticket.version}` : ""}
            </Link>
          ) : null}
          {ticket.order_id ? (
            <Link
              href={`/pedidos/${ticket.order_id}`}
              className="text-link underline-offset-4 hover:underline"
            >
              {t("orderLink")}
            </Link>
          ) : null}
        </div>
        {support ? (
          <dl className="text-muted-foreground grid gap-1 text-sm sm:grid-cols-2">
            <div>
              <dt className="inline">Cliente: </dt>
              <dd className="inline">
                {ticket.requester_name}
                {ticket.contact_email ? ` (${ticket.contact_email})` : ""}
              </dd>
            </div>
            <div>
              <dt className="inline">Asignado a: </dt>
              <dd className="inline">{ticket.assignee_name ?? "nadie"}</dd>
            </div>
            {ticket.due_at ? (
              <div>
                <dt className="inline">Responder antes de: </dt>
                <dd className="inline">{date(ticket.due_at)}</dd>
              </div>
            ) : null}
            {ticket.creator_due_at ? (
              <div>
                <dt className="inline">Plazo del creador: </dt>
                <dd className="inline">{date(ticket.creator_due_at)}</dd>
              </div>
            ) : null}
            {ticket.escalated_at ? (
              <div>
                <dt className="inline">Escalado: </dt>
                <dd className="inline">{date(ticket.escalated_at)}</dd>
              </div>
            ) : null}
          </dl>
        ) : ticket.viewer === "creator" && ticket.creator_due_at ? (
          <p className="text-sm font-medium">
            {t("creatorDue", { date: date(ticket.creator_due_at) })}
          </p>
        ) : null}
      </header>

      <ol className="space-y-4" aria-label={t("title")}>
        {messages.map((m) => {
          const mine = m.role === ticket.viewer;
          return (
            <li
              key={m.id}
              className={cn(
                "space-y-2 rounded-2xl border p-4",
                m.role === "system" && "bg-muted/50 text-sm",
                m.internal && "border-dashed",
                mine && "bg-card",
              )}
            >
              <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
                <span className="text-foreground font-medium">
                  {mine ? t("you") : (m.name ?? t(`roles.${m.role}`))}
                </span>
                <time dateTime={m.at}>{date(m.at)}</time>
                {m.internal ? (
                  <Badge variant="secondary">{t("internalBadge")}</Badge>
                ) : null}
              </p>
              <p className="whitespace-pre-wrap">{m.body}</p>
            </li>
          );
        })}
      </ol>

      {ticket.status === "closed" ? (
        <p className="text-muted-foreground">{t("closedNote")}</p>
      ) : (
        <section className="space-y-3">
          {ticket.status === "resolved" && ticket.viewer === "requester" ? (
            <p className="text-muted-foreground text-sm">{t("resolvedNote")}</p>
          ) : null}
          <ReplyForm ticketId={ticket.id} allowInternal={support} />
        </section>
      )}

      {support ? (
        <section
          aria-labelledby="gestion"
          className="bg-muted/50 space-y-3 rounded-2xl border p-6"
        >
          <h2 id="gestion" className="font-semibold">
            Gestión del caso
          </h2>
          <ManageTicketForm
            // Se vuelve a montar si el caso cambia (p. ej. tras responder).
            key={`${ticket.status}-${ticket.priority}-${ticket.shared_with_creator}`}
            ticketId={ticket.id}
            status={ticket.status}
            priority={ticket.priority}
            shared={ticket.shared_with_creator}
            canShare={ticket.artifact_id !== null}
          />
        </section>
      ) : null}
    </div>
  );
}
