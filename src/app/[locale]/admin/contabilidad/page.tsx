import type { Metadata } from "next";
import {
  assignReconciliation,
  closeReconciliation,
  decideAdjustment,
} from "@/app/[locale]/admin/actions";
import { AdminPage, Notice, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  getLedger,
  getLedgerPeriods,
  getReconciliation,
  listRefundOperations,
  type LedgerEntry,
} from "@/lib/admin/queries";
import {
  RECONCILIATION_LABELS,
  RECONCILIATION_STATUS,
} from "@/lib/admin/reconciliation";
import { formatSignedPrice } from "@/lib/format";
import type { Database } from "@/lib/supabase/database.types";
import { requireStaff } from "@/lib/supabase/session";
import { AdjustmentForm } from "./adjustment-form";
import { LedgerPeriods } from "./periods";
import { ReconcileForm } from "./reconcile-form";
import { RetryRefundForm } from "./retry-refund-form";

export const metadata: Metadata = {
  title: "Contabilidad",
  robots: { index: false },
};

type Account = Database["public"]["Enums"]["ledger_account"];

/** Saldo deudor positivo para cuentas de activo; acreedor para el resto. */
const ACCOUNTS: Record<Account, { label: string; sign: 1 | -1 }> = {
  stripe_balance: { label: "Saldo de Glivik en Stripe", sign: 1 },
  vat_payable: { label: "IVA por ingresar", sign: -1 },
  fee_revenue: { label: "Comisiones de Glivik", sign: -1 },
  creator_payable: { label: "Debido a creadores", sign: -1 },
  dispute_hold: { label: "Retenido por disputas", sign: 1 },
  adjustments: { label: "Ajustes manuales", sign: 1 },
};

const KINDS: Record<LedgerEntry["kind"], string> = {
  sale: "Venta",
  transfer: "Transferencia",
  refund: "Reembolso",
  transfer_reversal: "Recuperado del creador",
  dispute_opened: "Disputa abierta",
  dispute_won: "Disputa ganada",
  dispute_lost: "Disputa perdida",
  adjustment: "Ajuste",
};

export default function LedgerPage({
  searchParams,
}: PageProps<"/[locale]/admin/contabilidad">) {
  return (
    <AdminPage
      title="Contabilidad"
      description="Libro de solo anotación: cada cobro, comisión, transferencia, reembolso y disputa es un asiento que cuadra. Nada se edita: los errores se corrigen con un ajuste que aprueban dos personas."
    >
      <Ledger searchParams={searchParams} />
    </AdminPage>
  );
}

async function Ledger({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/contabilidad">, "searchParams">) {
  await requireStaff("/admin/contabilidad", "finance");
  const params = await searchParams;
  const [{ balances, entries, adjustments }, reconciliation, periods, refunds] =
    await Promise.all([
      getLedger(),
      getReconciliation(),
      getLedgerPeriods(),
      listRefundOperations(),
    ]);
  const total = balances.reduce((sum, b) => sum + b.balance_cents, 0);
  const pending = adjustments.filter((a) => a.approved === null);
  const decided = adjustments.filter((a) => a.approved !== null);

  return (
    <div className="space-y-10">
      {params.error === "evidencia" ? (
        <Notice>
          Para cerrar una incidencia, explica la evidencia (al menos 10
          caracteres).
        </Notice>
      ) : params.error === "conciliacion" ? (
        <Notice>
          No se ha podido actualizar la incidencia. Recarga e inténtalo de
          nuevo.
        </Notice>
      ) : params.error === "confirmar-cierre" ? (
        <Notice>Marca que has revisado el mes antes de cerrarlo.</Notice>
      ) : params.error === "cierre" ? (
        <Notice>
          No se ha podido cerrar el mes: revisa lo que lo impide y recarga.
        </Notice>
      ) : params.error ? (
        <Notice>
          No se ha podido decidir el ajuste. Recarga e inténtalo de nuevo.
        </Notice>
      ) : null}
      {params.asignada ? <Notice>Incidencia asignada a ti.</Notice> : null}
      {params.cerrada ? (
        <Notice>Incidencia cerrada con su evidencia.</Notice>
      ) : null}
      {params.aprobado ? <Notice>Ajuste aprobado y anotado.</Notice> : null}
      {params.rechazado ? <Notice>Ajuste rechazado.</Notice> : null}
      {params.periodo ? (
        <Notice>Mes cerrado. Su foto de saldos queda abajo.</Notice>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Saldos</h2>
        {balances.length === 0 ? (
          <EmptyState
            title="Sin movimientos"
            description="Aquí aparecerán los saldos cuando haya ventas de pago."
          />
        ) : (
          <>
            <dl className="divide-y rounded-2xl border">
              {balances.map((b) => (
                <div
                  key={`${b.account}-${b.currency}`}
                  className="flex justify-between gap-4 p-4 text-sm"
                >
                  <dt>{ACCOUNTS[b.account].label}</dt>
                  <dd className="font-mono">
                    {formatSignedPrice(
                      b.balance_cents * ACCOUNTS[b.account].sign,
                      b.currency,
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-sm">
              {total === 0 ? (
                <Badge variant="secondary">El libro cuadra</Badge>
              ) : (
                <Badge variant="destructive">
                  Descuadre de {formatSignedPrice(total)}: revísalo
                </Badge>
              )}
            </p>
          </>
        )}
      </section>

      {refunds.length > 0 ? (
        <section id="devoluciones" className="space-y-3">
          <h2 className="text-xl font-semibold">Devoluciones a medias</h2>
          <p className="text-muted-foreground text-sm">
            Se quedaron a mitad por un corte con Stripe. No las repitas en el
            panel de Stripe: «Reintentar» sigue donde se quedaron y no devuelve
            el dinero dos veces.
          </p>
          <ul className="divide-y rounded-2xl border">
            {refunds.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-3 p-4 text-sm"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-medium break-words">
                    {r.artifact_title} ·{" "}
                    {formatSignedPrice(r.amount_cents, r.currency)}
                  </p>
                  <p>
                    {r.status === "recovering"
                      ? "El comprador ya tiene su dinero. Falta recuperar la parte del creador."
                      : "No sabemos si Stripe la recibió."}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Pedido {r.order_id.slice(0, 8)} ·{" "}
                    {dateTime.format(new Date(r.created_at))} ·{" "}
                    {r.attempts === 1 ? "1 fallo" : `${r.attempts} fallos`}
                  </p>
                </div>
                <RetryRefundForm target={r.id} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section id="conciliacion" className="space-y-3">
        <h2 className="text-xl font-semibold">Conciliación con Stripe</h2>
        <p className="text-muted-foreground text-sm">
          Cada día se comparan los cobros, devoluciones, transferencias y
          disputas de Stripe con los pedidos y el libro. Las diferencias no se
          corrigen solas: quedan aquí hasta que desaparecen al volver a
          conciliar o las cierras con evidencia. Si hay que mover dinero, usa un
          ajuste.
        </p>
        <LastRun run={reconciliation.runs[0]} />
        <ReconcileForm />
        {reconciliation.exceptions.length === 0 ? (
          <p className="text-sm">
            <Badge variant="secondary">Sin incidencias abiertas</Badge>
          </p>
        ) : (
          <ul className="divide-y rounded-2xl border">
            {reconciliation.exceptions.map((e) => (
              <li key={e.id} className="space-y-2 p-4 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={e.status === "open" ? "destructive" : "outline"}
                  >
                    {RECONCILIATION_STATUS[e.status]}
                  </Badge>
                  <span className="font-medium">
                    {RECONCILIATION_LABELS[e.kind] ?? e.kind}
                  </span>
                  <span className="text-muted-foreground font-mono text-xs">
                    {e.provider_ref}
                    {e.order_id ? ` · pedido ${e.order_id.slice(0, 8)}` : ""}
                  </span>
                </p>
                <p>
                  {e.detail}
                  {e.expected_cents !== null || e.actual_cents !== null ? (
                    <span className="text-muted-foreground font-mono">
                      {" "}
                      (Stripe:{" "}
                      {e.expected_cents === null
                        ? "—"
                        : formatSignedPrice(e.expected_cents)}
                      ; Glivik:{" "}
                      {e.actual_cents === null
                        ? "—"
                        : formatSignedPrice(e.actual_cents)}
                      )
                    </span>
                  ) : null}
                </p>
                <p className="text-muted-foreground text-xs">
                  Vista el {dateTime.format(new Date(e.first_seen_at))}
                  {e.status === "pending"
                    ? " · reciente: puede ser un aviso que aún no ha llegado"
                    : ""}
                  {e.assigned_to ? ` · revisa @${e.assigned_to}` : ""}
                </p>
                <div className="flex flex-wrap items-start gap-2">
                  {e.assigned_to_me ? null : (
                    <form action={assignReconciliation}>
                      <input type="hidden" name="target" value={e.id} />
                      <SubmitButton size="sm" variant="outline">
                        Me la quedo
                      </SubmitButton>
                    </form>
                  )}
                  <details className="min-w-60 flex-1">
                    <summary className="cursor-pointer text-sm">
                      Cerrar con evidencia
                    </summary>
                    <form
                      action={closeReconciliation}
                      className="space-y-2 pt-2"
                    >
                      <input type="hidden" name="target" value={e.id} />
                      <label
                        htmlFor={`evidence-${e.id}`}
                        className="text-muted-foreground block text-xs"
                      >
                        Qué has comprobado y por qué no hace falta más (por
                        ejemplo, el identificador del ajuste o de la operación
                        en Stripe).
                      </label>
                      <textarea
                        id={`evidence-${e.id}`}
                        name="evidence"
                        required
                        minLength={10}
                        maxLength={1000}
                        rows={2}
                        className="w-full rounded-md border bg-transparent p-2 text-sm"
                      />
                      <SubmitButton size="sm">Cerrar incidencia</SubmitButton>
                    </form>
                  </details>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm">
          <a
            className="underline"
            href="/admin/contabilidad/conciliacion"
            download
          >
            Descargar informe (CSV)
          </a>{" "}
          ·{" "}
          <a
            className="underline"
            href="/admin/contabilidad/conciliacion?todas=1"
            download
          >
            con las cerradas
          </a>
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Ajustes pendientes</h2>
        {pending.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No hay ajustes pendientes.
          </p>
        ) : (
          <ul className="divide-y rounded-2xl border">
            {pending.map((a) => (
              <li key={a.id} className="space-y-2 p-4 text-sm">
                <p>
                  <span className="font-mono">
                    {formatSignedPrice(a.amount_cents)}
                  </span>{" "}
                  a @{a.creator_username} · {a.reason}
                </p>
                <p className="text-muted-foreground text-xs">
                  Propuesto por @{a.requested_by} el{" "}
                  {dateTime.format(new Date(a.requested_at))}
                </p>
                {a.mine ? (
                  <p className="text-muted-foreground text-xs">
                    Lo propusiste tú: lo tiene que aprobar otra persona de
                    finanzas.
                  </p>
                ) : (
                  <form action={decideAdjustment} className="flex gap-2">
                    <input type="hidden" name="target" value={a.id} />
                    <SubmitButton name="decision" value="approve" size="sm">
                      Aprobar
                    </SubmitButton>
                    <SubmitButton
                      name="decision"
                      value="reject"
                      size="sm"
                      variant="outline"
                    >
                      Rechazar
                    </SubmitButton>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        <details className="rounded-2xl border p-4">
          <summary className="cursor-pointer text-sm font-medium">
            Proponer un ajuste
          </summary>
          <div className="pt-4">
            <AdjustmentForm />
          </div>
        </details>
        {decided.length > 0 ? (
          <ul className="text-muted-foreground space-y-1 text-xs">
            {decided.slice(0, 20).map((a) => (
              <li key={a.id}>
                {a.approved ? "Aprobado" : "Rechazado"} por @{a.decided_by}:{" "}
                {formatSignedPrice(a.amount_cents)} a @{a.creator_username} ·{" "}
                {a.reason}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <LedgerPeriods
        periods={periods.periods}
        next={periods.next}
        account={(key) => ACCOUNTS[key as Account] ?? { label: key, sign: 1 }}
      />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Últimos asientos</h2>
        {entries.length === 0 ? (
          <p className="text-muted-foreground text-sm">Aún no hay asientos.</p>
        ) : (
          <ul className="divide-y rounded-2xl border">
            {entries.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-center gap-2 p-3 text-sm"
              >
                <Badge variant="outline">{KINDS[e.kind]}</Badge>
                <span className="font-mono">
                  {formatSignedPrice(e.amount_cents, e.currency)}
                </span>
                <span className="text-muted-foreground text-xs">
                  {dateTime.format(new Date(e.created_at))}
                  {e.creator_username ? ` · @${e.creator_username}` : ""}
                  {e.order_id
                    ? ` · pedido ${e.order_id.slice(0, 8)}`
                    : ""} · {e.memo}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function LastRun({
  run,
}: {
  run:
    Awaited<ReturnType<typeof getReconciliation>>["runs"][number] | undefined;
}) {
  if (!run)
    return (
      <p className="text-muted-foreground text-sm">
        Aún no se ha ejecutado. En producción se ejecuta cada día a las 5:13
        (hora de Madrid); en staging hay que activarla en Vercel.
      </p>
    );
  return (
    <p className="text-muted-foreground text-sm">
      Última ejecución: {dateTime.format(new Date(run.started_at))} ·{" "}
      {run.checked} pagos revisados · {run.recovered} pedidos recuperados ·{" "}
      {run.found_count} diferencias
      {run.finished_at ? "" : " · no terminó"}
      {run.error ? ` · con fallos: ${run.error}` : ""}
    </p>
  );
}
