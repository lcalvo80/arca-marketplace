import type { Metadata } from "next";
import { AdminPage, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { getWaitlistSurveySummary } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/supabase/session";
import {
  SURVEY_CATEGORIES,
  SURVEY_PRICES,
  type SurveySummary,
} from "@/lib/waitlist";

export const metadata: Metadata = {
  title: "Encuesta",
  robots: { index: false },
};

const ROLE_LABEL = {
  buyer: "Comprar",
  creator: "Vender",
  both: "Las dos cosas",
} as const;

const PRICE_LABEL: Record<(typeof SURVEY_PRICES)[number], string> = {
  gratis: "Solo gratis",
  hasta_5: "Hasta 5 €",
  "5_15": "De 5 a 15 €",
  "15_30": "De 15 a 30 €",
  mas_30: "Más de 30 €",
};

const CATEGORY_LABEL: Record<(typeof SURVEY_CATEGORIES)[number], string> = {
  productividad: "Productividad",
  negocios: "Negocios",
  automatizacion: "Automatización",
  educacion: "Educación",
  diseno: "Diseño",
  desarrollo: "Desarrollo",
  utilidades: "Utilidades",
};

export default function SurveyPage() {
  return (
    <AdminPage
      title="Encuesta de la lista de espera"
      description="Qué buscan y cuánto pagarían quienes se apuntan (C27). Es anónima: no se guarda con el correo."
    >
      <Summary />
    </AdminPage>
  );
}

async function Summary() {
  await requireStaff("/admin/encuesta", "admin");
  const data = await getWaitlistSurveySummary();
  if (data.total === 0)
    return (
      <EmptyState
        title="Sin respuestas todavía"
        description="La encuesta aparece al apuntarse a la lista de espera. Es voluntaria."
      />
    );
  return (
    <div className="space-y-8">
      <p className="text-lg">
        <strong className="font-mono tabular-nums">{data.total}</strong>{" "}
        {data.total === 1 ? "respuesta" : "respuestas"}
      </p>
      <div className="grid gap-6 lg:grid-cols-3">
        <Counts
          title="Cuánto pagarían"
          total={data.total}
          rows={SURVEY_PRICES.map((k) => [PRICE_LABEL[k], data.prices[k]])}
        />
        <Counts
          title="Qué les interesa"
          note="Se pueden marcar varias; el porcentaje es sobre el total de respuestas."
          total={data.total}
          rows={SURVEY_CATEGORIES.map((k) => [
            CATEGORY_LABEL[k],
            data.categories[k],
          ])}
        />
        <Counts
          title="Vienen a"
          total={data.total}
          rows={(["buyer", "creator", "both"] as const).map((k) => [
            ROLE_LABEL[k],
            data.roles[k],
          ])}
        />
      </div>
      <Comments comments={data.comments} />
    </div>
  );
}

function Counts({
  title,
  note,
  total,
  rows,
}: {
  title: string;
  note?: string;
  total: number;
  rows: [string, number | undefined][];
}) {
  return (
    <section className="space-y-3 rounded-2xl border p-4">
      <h2 className="font-semibold">{title}</h2>
      {note ? <p className="text-muted-foreground text-xs">{note}</p> : null}
      <table className="w-full text-sm">
        <caption className="sr-only">{title}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Respuesta</th>
            <th scope="col">Personas</th>
            <th scope="col">Porcentaje</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map(([label, n = 0]) => (
            <tr key={label}>
              <th scope="row" className="py-2 text-left font-normal">
                {label}
              </th>
              <td className="py-2 text-right font-mono tabular-nums">{n}</td>
              <td className="text-muted-foreground w-16 py-2 text-right font-mono tabular-nums">
                {Math.round((n / total) * 100)} %
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Comments({ comments }: { comments: SurveySummary["comments"] }) {
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Herramientas que piden</h2>
      {comments.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          Nadie ha escrito un comentario todavía.
        </p>
      ) : (
        <ul className="divide-y rounded-2xl border">
          {comments.map((c, i) => (
            <li key={`${c.created_at}-${i}`} className="space-y-1 p-4">
              <p className="whitespace-pre-line">{c.comment}</p>
              <p className="text-muted-foreground text-xs">
                {dateTime.format(new Date(c.created_at))}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-muted-foreground text-xs">
        Los 30 más recientes. Si alguien escribe datos personales aquí, no los
        copies a otros sitios.
      </p>
    </section>
  );
}
