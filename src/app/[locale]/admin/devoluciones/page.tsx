import type { Metadata } from "next";
import { AdminPage, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { getStaffAccess, requireStaff } from "@/lib/supabase/session";
import { holds } from "@/lib/auth/staff";
import {
  listRefundRequests,
  type AdminRefundRequest,
} from "@/lib/admin/queries";
import { formatPrice } from "@/lib/format";
import type { RefundReason, RefundRemedy } from "@/lib/purchase/refunds";

import { DecideRefundForm } from "./decide-form";

export const metadata: Metadata = {
  title: "Devoluciones",
  robots: { index: false },
};

const REASON: Record<RefundReason, string> = {
  not_supplied: "No recibido",
  not_conforming: "No funciona como se describe",
  incompatible: "No es compatible",
  withdrawal: "Desistimiento",
  other: "Otra causa",
};

const STATUS: Record<AdminRefundRequest["status"], string> = {
  open: "Abierta",
  correcting: "En corrección",
  approved: "Aprobada (esperando a Stripe)",
  refunded: "Devuelta",
  rejected: "Rechazada",
  failed: "Error de Stripe: volver a decidir",
};

/** Lo que propone la ley según el motivo; quien decide puede cambiarlo. */
function suggestion(r: AdminRefundRequest): RefundRemedy {
  if (
    r.reason === "withdrawal" &&
    !r.consent_given &&
    r.within_withdrawal_period
  )
    return "withdrawal";
  if (r.reason === "not_supplied") return "termination";
  return "correction";
}

export default function RefundsPage({
  searchParams,
}: PageProps<"/[locale]/admin/devoluciones">) {
  return (
    <AdminPage
      title="Devoluciones"
      description="Solicitudes de devolución, con 72 horas para decidir. Vías: corregir, rebajar el precio, devolver lo que queda (resolución o desistimiento) o rechazar con motivo. Descargar no impide devolver. Nunca se devuelve más de lo cobrado."
    >
      <Requests searchParams={searchParams} />
    </AdminPage>
  );
}

async function Requests({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/devoluciones">, "searchParams">) {
  await requireStaff("/admin/devoluciones", ["support", "finance"]);
  const all = (await searchParams).todas === "1";
  const [requests, access] = await Promise.all([
    listRefundRequests(!all),
    getStaffAccess(),
  ]);
  const canMoveMoney = holds(access, "finance");
  const now = new Date().getTime();

  return (
    <div className="space-y-6">
      <p className="text-sm">
        <Link
          href={all ? "/admin/devoluciones" : "/admin/devoluciones?todas=1"}
          className="text-link underline-offset-4 hover:underline"
        >
          {all ? "Ver solo las pendientes" : "Ver también las cerradas"}
        </Link>
      </p>
      {requests.length === 0 ? (
        <EmptyState
          title="Sin solicitudes"
          description="Aquí llegarán las devoluciones que pidan los compradores."
        />
      ) : (
        <ul className="space-y-4">
          {requests.map((r) => {
            const late =
              (r.status === "open" || r.status === "failed") &&
              new Date(r.due_at).getTime() < now;
            const decidable =
              r.status === "open" ||
              r.status === "correcting" ||
              r.status === "failed";
            return (
              <li key={r.id} className="space-y-3 rounded-2xl border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{r.artifact_title}</h2>
                  <Badge variant={late ? "destructive" : "secondary"}>
                    {STATUS[r.status]}
                  </Badge>
                  {late ? (
                    <Badge variant="destructive">Fuera de plazo</Badge>
                  ) : null}
                </div>
                <dl className="text-muted-foreground grid gap-1 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="inline">Comprador: </dt>
                    <dd className="inline">@{r.buyer_username}</dd>
                  </div>
                  <div>
                    <dt className="inline">Motivo: </dt>
                    <dd className="inline">{REASON[r.reason]}</dd>
                  </div>
                  <div>
                    <dt className="inline">Cobrado: </dt>
                    <dd className="inline">
                      {formatPrice(r.order_amount_cents, r.currency)} · queda
                      por devolver {formatPrice(r.refundable_cents, r.currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">Acceso inmediato aceptado: </dt>
                    <dd className="inline">
                      {r.consent_given ? "sí" : "no"} ·{" "}
                      {r.within_withdrawal_period
                        ? "dentro de 14 días"
                        : "pasados 14 días"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">Pedida: </dt>
                    <dd className="inline">
                      {dateTime.format(new Date(r.created_at))} · decidir antes
                      de {dateTime.format(new Date(r.due_at))}
                    </dd>
                  </div>
                  {r.ticket_number ? (
                    <div>
                      <dt className="inline">Caso: </dt>
                      <dd className="inline">
                        <Link
                          href={`/account/tickets/${r.ticket_id}`}
                          className="text-link underline-offset-4 hover:underline"
                        >
                          #{r.ticket_number}
                        </Link>
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <p className="text-sm whitespace-pre-line">{r.description}</p>
                {r.remedy && r.amount_cents ? (
                  <p className="text-sm">
                    Aprobado: {formatPrice(r.amount_cents, r.currency)}
                  </p>
                ) : null}
                {decidable ? (
                  <DecideRefundForm
                    target={r.id}
                    ticket={r.ticket_id}
                    refundable={formatPrice(r.refundable_cents, r.currency)}
                    canMoveMoney={canMoveMoney}
                    suggested={suggestion(r)}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
