import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminPage, dateTime } from "@/components/admin/admin-page";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import {
  DEFINITIONS,
  QUEUES,
  SMALL_SAMPLE,
  isSmallSample,
  ratio,
  type WorkQueue,
} from "@/lib/admin/indicators";
import {
  getBusinessKpis,
  getFinanceKpis,
  getWorkQueues,
} from "@/lib/admin/queries";
import { holds } from "@/lib/auth/staff";
import { formatSignedPrice } from "@/lib/format";
import { getStaffAccess, requireStaff } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Indicadores",
  robots: { index: false },
};

const monthFormat = new Intl.DateTimeFormat("es-ES", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default function IndicatorsPage() {
  return (
    <AdminPage
      title="Indicadores"
      description="Qué hay pendiente ahora y cómo va el negocio. Se calcula al abrir la página. Los meses son naturales, en hora de Madrid."
    >
      <Indicators />
    </AdminPage>
  );
}

async function Indicators() {
  await requireStaff("/admin/indicadores", ["moderator", "support", "finance"]);
  const access = await getStaffAccess();
  return (
    <div className="space-y-10">
      <Queues queues={await getWorkQueues()} />
      {holds(access, "finance") ? <Finance /> : null}
      {holds(access, "admin") ? <Business /> : null}
      {holds(access, "finance") ? <Definitions /> : null}
    </div>
  );
}

function Queues({ queues }: { queues: WorkQueue[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Pendiente ahora</h2>
      <ul className="divide-y rounded-2xl border">
        {queues.map((q) => {
          const queue = QUEUES[q.queue];
          if (!queue) return null;
          return (
            <li
              key={q.queue}
              className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm"
            >
              <div className="space-y-1">
                <Link href={queue.href} className="text-link underline">
                  {queue.label}
                </Link>
                {q.oldest ? (
                  <p className="text-muted-foreground text-xs">
                    La más antigua, del {dateTime.format(new Date(q.oldest))}
                  </p>
                ) : null}
              </div>
              <p className="flex items-center gap-2">
                {queue.late && q.late > 0 ? (
                  <Badge variant="destructive">
                    {q.late} {queue.late}
                  </Badge>
                ) : null}
                <span className="text-lg font-semibold tabular-nums">
                  {q.total}
                </span>
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

async function Finance() {
  const rows = await getFinanceKpis();
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Dinero por mes</h2>
      <Table
        caption="Dinero por mes"
        head={[
          "Mes",
          "Ventas",
          "Ventas brutas",
          "Devuelto",
          "Disputas perdidas",
          "Ventas netas",
          "IVA",
          "Comisión de Glivik",
          "Pagos completados",
          "Pedidos devueltos",
          "Disputas",
        ]}
        rows={rows.map((r) => ({
          key: r.month,
          head: (
            <>
              {monthFormat.format(new Date(r.month))}
              {r.period_closed ? (
                <span className="text-muted-foreground block text-xs">
                  cerrado
                </span>
              ) : null}
            </>
          ),
          cells: [
            r.sales,
            formatSignedPrice(r.gross_cents),
            formatSignedPrice(r.refunded_cents),
            formatSignedPrice(r.lost_disputes_cents),
            formatSignedPrice(r.net_cents),
            formatSignedPrice(r.vat_cents),
            formatSignedPrice(r.fee_cents),
            <Ratio key="c" part={r.checkouts_paid} whole={r.checkouts} />,
            <Ratio key="r" part={r.refunded_orders} whole={r.sales} />,
            r.disputes,
          ],
        }))}
      />
      <p className="text-muted-foreground text-sm">
        El margen real y el coste de conseguir cada cliente no se muestran:
        Glivik aún no guarda lo que cobra Stripe por cada pago ni lo que se
        gasta en promoción.
      </p>
      <p className="text-sm">
        <a className="underline" href="/admin/indicadores/informe" download>
          Descargar los últimos 12 meses (CSV)
        </a>
      </p>
    </section>
  );
}

async function Business() {
  const { months, catalog } = await getBusinessKpis();
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Catálogo y personas</h2>
      <dl className="grid gap-px overflow-hidden rounded-2xl border sm:grid-cols-2 lg:grid-cols-3">
        <Fact label="Productos publicados">
          {catalog.active_products} ({catalog.active_free_products} gratuitos)
        </Fact>
        <Fact label="Categorías con productos">
          {catalog.active_categories}
        </Fact>
        <Fact label="Creadores con productos">{catalog.active_creators}</Fact>
        <Fact label="Compradores de pago">{catalog.buyers}</Fact>
        <Fact label="Compradores que repiten">
          <Ratio part={catalog.repeat_buyers} whole={catalog.buyers} />
        </Fact>
        <Fact label="Lista de espera">{catalog.waitlist}</Fact>
      </dl>
      <Table
        caption="Actividad por mes"
        head={[
          "Mes",
          "Cuentas nuevas",
          "Productos publicados",
          "Gratuitos conseguidos",
          "Descargas",
          "Instalaciones que funcionan",
          "Casos de soporte",
        ]}
        rows={months.map((m) => ({
          key: m.month,
          head: monthFormat.format(new Date(m.month)),
          cells: [
            m.signups,
            m.published,
            m.free_claims,
            m.downloads,
            <Ratio key="i" part={m.installs_ok} whole={m.installs_answered} />,
            m.tickets,
          ],
        }))}
      />
    </section>
  );
}

function Definitions() {
  return (
    <details className="rounded-2xl border p-4">
      <summary className="cursor-pointer text-sm font-medium">
        Qué significa cada cifra
      </summary>
      <dl className="space-y-3 pt-4 text-sm">
        {DEFINITIONS.map(([name, meaning]) => (
          <div key={name}>
            <dt className="font-medium">{name}</dt>
            <dd className="text-muted-foreground">{meaning}</dd>
          </div>
        ))}
        <div>
          <dt className="font-medium">Pocos datos</dt>
          <dd className="text-muted-foreground">
            El porcentaje sale de menos de {SMALL_SAMPLE} casos: puede cambiar
            mucho con uno solo.
          </dd>
        </div>
      </dl>
    </details>
  );
}

function Ratio({ part, whole }: { part: number; whole: number }) {
  return (
    <>
      {ratio(part, whole)}
      {isSmallSample(whole) ? (
        <span className="text-muted-foreground block text-xs">pocos datos</span>
      ) : null}
    </>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1 p-4">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-lg font-semibold">{children}</dd>
    </div>
  );
}

/** Tabla ancha: en el móvil se desplaza dentro de su marco, también con el teclado. */
function Table({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: { key: string; head: ReactNode; cells: ReactNode[] }[];
}) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border"
    >
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b">
            {head.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={`text-muted-foreground p-3 align-bottom text-xs font-medium ${i === 0 ? "text-left" : "text-right"}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.key}>
              <th
                scope="row"
                className="p-3 text-left font-medium whitespace-nowrap"
              >
                {r.head}
              </th>
              {r.cells.map((cell, i) => (
                <td
                  key={head[i + 1]}
                  className="p-3 text-right whitespace-nowrap tabular-nums"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
