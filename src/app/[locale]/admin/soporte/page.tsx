import type { Metadata } from "next";
import { AdminPage, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { TicketStatusBadge } from "@/components/support/ticket-status";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/supabase/session";
import {
  PRIORITY_LABEL,
  TICKET_STATUSES,
  type TicketStatus,
} from "@/lib/support/tickets";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Soporte",
  robots: { index: false },
};

const FILTERS: { value: TicketStatus | null; label: string }[] = [
  { value: null, label: "Todos" },
  { value: "waiting", label: "Esperando al cliente" },
  { value: "resolved", label: "Resueltos" },
  { value: "closed", label: "Cerrados" },
];

/**
 * Bandeja de soporte (SUP-03, VEN-06). Por defecto, todos los casos con lo que hay que atender delante:
 * primero lo vencido y lo urgente. Los plazos son una propuesta (D06).
 */
export default function SupportInboxPage({
  searchParams,
}: PageProps<"/[locale]/admin/soporte">) {
  return (
    <AdminPage
      title="Soporte"
      description="Casos de compradores y visitantes. Plazos de primera respuesta propuestos (pendientes de D06): urgente 4 h, alta 24 h, normal 48 h, baja 5 días. Un caso compartido con el creador vuelve aquí si no responde en 72 h."
    >
      <Inbox searchParams={searchParams} />
    </AdminPage>
  );
}

async function Inbox({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/soporte">, "searchParams">) {
  await requireStaff("/admin/soporte", "support");
  const sp = await searchParams;
  const raw = Array.isArray(sp.estado) ? sp.estado[0] : sp.estado;
  const status = TICKET_STATUSES.find((s) => s === raw) ?? null;
  const supabase = await createClient();
  const { data } = supabase
    ? await supabase.rpc("admin_tickets", { only_status: status })
    : { data: null };
  const tickets = data ?? [];
  return (
    <div className="space-y-4">
      <nav aria-label="Filtrar casos" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.label}
            href={
              f.value ? `/admin/soporte?estado=${f.value}` : "/admin/soporte"
            }
            aria-current={f.value === status ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm",
              f.value === status
                ? "border-ring bg-card font-medium"
                : "text-muted-foreground hover:bg-muted border-transparent",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {tickets.length === 0 ? (
        <EmptyState title="No hay casos aquí." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Caso</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Prioridad</th>
                <th className="px-4 py-3 font-medium">Responder antes de</th>
                <th className="px-4 py-3 font-medium">Asignado</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/account/tickets/${ticket.id}`}
                      className="text-link font-medium underline-offset-4 hover:underline"
                    >
                      #{ticket.number} · {ticket.subject}
                    </Link>
                    {ticket.artifact_title ? (
                      <span className="text-muted-foreground block">
                        {ticket.artifact_title}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <TicketStatusBadge status={ticket.status} />
                  </td>
                  <td className="px-4 py-3">
                    {PRIORITY_LABEL[ticket.priority]}
                    {ticket.escalated_at ? (
                      <Badge variant="secondary" className="ml-2">
                        Escalado
                      </Badge>
                    ) : null}
                  </td>
                  <td
                    className={cn(
                      "px-4 py-3 whitespace-nowrap",
                      ticket.overdue && "text-destructive font-medium",
                    )}
                  >
                    {dateTime.format(new Date(ticket.due_at))}
                    {ticket.overdue ? " · vencido" : ""}
                  </td>
                  <td className="px-4 py-3">{ticket.assignee_name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
