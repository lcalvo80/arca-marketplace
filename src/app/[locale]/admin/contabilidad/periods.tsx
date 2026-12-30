import { closeLedgerPeriod } from "@/app/[locale]/admin/actions";
import { dateTime } from "@/components/admin/admin-page";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "@/components/ui/submit-button";
import type { LedgerPeriod, NextLedgerPeriod } from "@/lib/admin/queries";
import { formatSignedPrice, type Currency } from "@/lib/format";

const month = new Intl.DateTimeFormat("es-ES", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** «diciembre de 2026» a partir del primer día del mes (AAAA-MM-01). */
function monthName(period: string): string {
  return month.format(new Date(`${period}T00:00:00Z`));
}

type Total = {
  account: string;
  currency: Currency;
  debit_cents: number;
  credit_cents: number;
  balance_cents: number;
};

function totalsOf(value: unknown): Total[] {
  return Array.isArray(value)
    ? value.filter(
        (t): t is Total =>
          typeof t === "object" &&
          t !== null &&
          typeof (t as Total).account === "string" &&
          typeof (t as Total).balance_cents === "number",
      )
    : [];
}

/** Cierre mensual del libro (PAY-03): el mes que toca y los ya cerrados. */
export function LedgerPeriods({
  periods,
  next,
  account,
}: {
  periods: LedgerPeriod[];
  next: NextLedgerPeriod | null;
  /** Nombre de la cuenta y signo con el que se muestra su saldo. */
  account: (key: string) => { label: string; sign: 1 | -1 };
}) {
  return (
    <section id="periodos" className="space-y-3">
      <h2 className="text-xl font-semibold">Cierre de meses</h2>
      <p className="text-muted-foreground text-sm">
        Cerrar un mes guarda sus movimientos y los saldos al terminarlo. Después
        no se puede anotar nada con fecha de ese mes ni reabrirlo: lo que llegue
        tarde (por ejemplo, una devolución) se anota en el mes abierto.
      </p>
      {next ? (
        <div className="space-y-3 rounded-2xl border p-4">
          <p className="text-sm">
            Toca cerrar <strong>{monthName(next.period)}</strong> ·{" "}
            {next.entries} asientos.
          </p>
          {next.blockers.length > 0 ? (
            <ul className="text-destructive list-disc pl-5 text-sm">
              {next.blockers.map((b) => (
                <li key={b}>{b}.</li>
              ))}
            </ul>
          ) : (
            <form action={closeLedgerPeriod} className="space-y-3">
              <input type="hidden" name="period" value={next.period} />
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  name="confirm"
                  required
                  className="mt-1"
                />
                <span>
                  He revisado el mes y entiendo que el cierre no se deshace.
                </span>
              </label>
              <SubmitButton>Cerrar {monthName(next.period)}</SubmitButton>
            </form>
          )}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          No hay ningún mes terminado por cerrar.
        </p>
      )}
      {periods.length > 0 ? (
        <ul className="space-y-3">
          {periods.map((p) => (
            <li key={p.period} className="rounded-2xl border p-4 text-sm">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                  <span className="font-medium capitalize">
                    {monthName(p.period)}
                  </span>
                  <Badge variant="secondary">Cerrado</Badge>
                  <span className="text-muted-foreground">
                    {p.entries} asientos ·{" "}
                    {dateTime.format(new Date(p.closed_at))}
                    {p.closed_by ? ` por @${p.closed_by}` : ""}
                  </span>
                </summary>
                <table className="mt-3 w-full text-left">
                  <thead className="text-muted-foreground text-xs">
                    <tr>
                      <th className="py-1 font-normal">Cuenta</th>
                      <th className="py-1 text-right font-normal">Debe</th>
                      <th className="py-1 text-right font-normal">Haber</th>
                      <th className="py-1 text-right font-normal">
                        Saldo al cierre
                      </th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {totalsOf(p.totals).map((t) => (
                      <tr key={`${t.account}-${t.currency}`}>
                        <td className="py-1 font-sans">
                          {account(t.account).label}
                        </td>
                        <td className="py-1 text-right">
                          {formatSignedPrice(t.debit_cents, t.currency)}
                        </td>
                        <td className="py-1 text-right">
                          {formatSignedPrice(t.credit_cents, t.currency)}
                        </td>
                        <td className="py-1 text-right">
                          {formatSignedPrice(
                            t.balance_cents * account(t.account).sign,
                            t.currency,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
