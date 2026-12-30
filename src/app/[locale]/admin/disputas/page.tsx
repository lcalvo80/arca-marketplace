import type { Metadata } from "next";
import { submitDisputeEvidence } from "@/app/[locale]/admin/actions";
import { AdminPage, Notice, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/submit-button";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { listDisputes, type AdminDispute } from "@/lib/admin/queries";
import { formatPrice } from "@/lib/format";
import {
  buildDisputeEvidence,
  parseDisputeFacts,
  type DisputeEvidence,
} from "@/lib/stripe/dispute-evidence";
import { requireStaff } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Disputas",
  robots: { index: false },
};

const STATUS: Record<string, { label: string; urgent: boolean }> = {
  open: { label: "Sin borrador", urgent: true },
  draft: { label: "Borrador listo en Stripe", urgent: false },
  draft_failed: { label: "No se pudo preparar el borrador", urgent: true },
  submitted: { label: "Pruebas enviadas", urgent: false },
  won: { label: "Ganada", urgent: false },
  lost: { label: "Perdida", urgent: false },
};

const FIELDS: Record<keyof DisputeEvidence, string> = {
  product_description: "Producto",
  customer_name: "Comprador",
  customer_email_address: "Correo del comprador",
  service_date: "Fecha del servicio",
  access_activity_log: "Registro de descargas",
  refund_policy_disclosure: "Textos aceptados",
  refund_refusal_explanation: "Devoluciones",
  uncategorized_text: "Resumen",
};

const ERRORS: Record<string, string> = {
  revisar: "Marca que has revisado las pruebas antes de enviarlas.",
  pagos: "Los pagos están apagados: no se puede hablar con Stripe.",
  estado:
    "La disputa ya no admite pruebas (enviadas o resueltas). Recarga la página.",
  stripe:
    "Stripe no ha aceptado el envío. Revisa la disputa en el panel de Stripe (ver el runbook de disputas).",
  anotar:
    "Stripe recibió las pruebas, pero no se pudo anotar aquí. Avisa a un admin para revisarlo.",
};

export default function DisputesPage({
  searchParams,
}: PageProps<"/[locale]/admin/disputas">) {
  return (
    <AdminPage
      title="Disputas"
      description="Cuando un banco abre una disputa, Glivik deja en Stripe un borrador de pruebas con los datos del pedido. Revísalo y envíalo antes de la fecha límite: el envío es único y no se puede corregir."
    >
      <Disputes searchParams={searchParams} />
    </AdminPage>
  );
}

async function Disputes({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/disputas">, "searchParams">) {
  await requireStaff("/admin/disputas", "finance");
  const params = await searchParams;
  const all = params.todas === "1";
  const disputes = await listDisputes(!all);
  const error = typeof params.error === "string" ? ERRORS[params.error] : null;
  const now = new Date().getTime();

  return (
    <div className="space-y-6">
      {error ? <Notice>{error}</Notice> : null}
      {params.enviada ? (
        <Notice>Pruebas enviadas al banco a través de Stripe.</Notice>
      ) : null}
      <p className="text-sm">
        <Link
          href={all ? "/admin/disputas" : "/admin/disputas?todas=1"}
          className="text-link underline-offset-4 hover:underline"
        >
          {all ? "Ver solo las pendientes" : "Ver también las cerradas"}
        </Link>
      </p>
      {disputes.length === 0 ? (
        <EmptyState
          title="Sin disputas"
          description="Aquí aparecerán los contracargos que abran los bancos."
        />
      ) : (
        <ul className="space-y-4">
          {disputes.map((d) => (
            <DisputeItem key={d.dispute_id} dispute={d} now={now} />
          ))}
        </ul>
      )}
    </div>
  );
}

function DisputeItem({
  dispute: d,
  now,
}: {
  dispute: AdminDispute;
  now: number;
}) {
  const status = STATUS[d.status] ?? { label: d.status, urgent: false };
  const pending = ["open", "draft", "draft_failed"].includes(d.status);
  const due = d.due_by ? new Date(d.due_by).getTime() : null;
  const late = pending && due !== null && due < now;
  const soon = pending && due !== null && !late && due - now < 3 * 86_400_000;
  const facts = parseDisputeFacts(d.facts);
  const evidence = facts ? buildDisputeEvidence(facts, siteConfig.url) : null;

  return (
    <li className="space-y-3 rounded-2xl border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold">
          {facts?.artifact_title ?? "Pedido sin datos"}
        </h2>
        <Badge variant={status.urgent || late ? "destructive" : "secondary"}>
          {status.label}
        </Badge>
        {late ? <Badge variant="destructive">Fuera de plazo</Badge> : null}
        {soon ? (
          <Badge variant="destructive">Vence en menos de 3 días</Badge>
        ) : null}
      </div>
      <dl className="text-muted-foreground grid gap-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="inline">Disputa: </dt>
          <dd className="inline font-mono">{d.dispute_id}</dd>
        </div>
        <div>
          <dt className="inline">Importe retenido: </dt>
          <dd className="inline">{formatPrice(d.amount_cents, d.currency)}</dd>
        </div>
        <div>
          <dt className="inline">Fecha límite: </dt>
          <dd className="inline">
            {d.due_by
              ? dateTime.format(new Date(d.due_by))
              : "Stripe no la indicó"}
          </dd>
        </div>
        <div>
          <dt className="inline">Abierta: </dt>
          <dd className="inline">{dateTime.format(new Date(d.created_at))}</dd>
        </div>
        {d.submitted_at ? (
          <div>
            <dt className="inline">Enviada: </dt>
            <dd className="inline">
              {dateTime.format(new Date(d.submitted_at))}
              {d.submitted_by ? ` por @${d.submitted_by}` : ""}
            </dd>
          </div>
        ) : null}
        {d.error ? (
          <div className="sm:col-span-2">
            <dt className="inline">Último error: </dt>
            <dd className="inline">{d.error}</dd>
          </div>
        ) : null}
      </dl>
      {evidence ? (
        <details className="rounded-xl border p-3 text-sm">
          <summary className="cursor-pointer font-medium">
            Pruebas que se enviarán (en inglés, las lee el banco)
          </summary>
          <dl className="mt-3 space-y-3">
            {(Object.keys(FIELDS) as (keyof DisputeEvidence)[])
              .filter((key) => evidence[key])
              .map((key) => (
                <div key={key}>
                  <dt className="font-medium">{FIELDS[key]}</dt>
                  <dd className="text-muted-foreground whitespace-pre-wrap">
                    {evidence[key]}
                  </dd>
                </div>
              ))}
          </dl>
        </details>
      ) : null}
      {pending && evidence ? (
        <form action={submitDisputeEvidence} className="space-y-3">
          <input type="hidden" name="dispute" value={d.dispute_id} />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="reviewed" required className="mt-1" />
            <span>
              He revisado las pruebas y entiendo que el envío es único: después
              no se pueden añadir ni corregir.
            </span>
          </label>
          <SubmitButton>Enviar pruebas al banco</SubmitButton>
        </form>
      ) : null}
    </li>
  );
}
