import type { Metadata } from "next";
import { decideAdjustment } from "@/app/[locale]/admin/actions";
import { AdminPage, Notice, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getLedger, type LedgerEntry } from "@/lib/admin/queries";
import { formatSignedPrice } from "@/lib/format";
import type { Database } from "@/lib/supabase/database.types";
import { requireStaff } from "@/lib/supabase/session";
import { AdjustmentForm } from "./adjustment-form";

export const metadata: Metadata = {
  title: "Contabilidad",
  robots: { index: false },
};

type Account = Database["public"]["Enums"]["ledger_account"];

/** Saldo deudor positivo para cuentas de activo; acreedor para el resto. */
const ACCOUNTS: Record<Account, { label: string; sign: 1 | -1 }> = {
  stripe_balance: { label: "Saldo de Arca en Stripe", sign: 1 },
  vat_payable: { label: "IVA por ingresar", sign: -1 },
  fee_revenue: { label: "Comisiones de Arca", sign: -1 },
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
  const { balances, entries, adjustments } = await getLedger();
  const total = balances.reduce((sum, b) => sum + b.balance_cents, 0);
  const pending = adjustments.filter((a) => a.approved === null);
  const decided = adjustments.filter((a) => a.approved !== null);

  return (
    <div className="space-y-10">
      {params.error ? (
        <Notice>
          No se ha podido decidir el ajuste. Recarga e inténtalo de nuevo.
        </Notice>
      ) : null}
      {params.aprobado ? <Notice>Ajuste aprobado y anotado.</Notice> : null}
      {params.rechazado ? <Notice>Ajuste rechazado.</Notice> : null}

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
                    <Button
                      type="submit"
                      name="decision"
                      value="approve"
                      size="sm"
                    >
                      Aprobar
                    </Button>
                    <Button
                      type="submit"
                      name="decision"
                      value="reject"
                      size="sm"
                      variant="outline"
                    >
                      Rechazar
                    </Button>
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
