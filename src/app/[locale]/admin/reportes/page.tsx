import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import {
  decideAppeal,
  decideReport,
  liftSuspension,
} from "@/app/[locale]/admin/actions";
import { AdminPage, Notice, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  getReports,
  listAppeals,
  type AdminAppeal,
  type ReportRow,
} from "@/lib/admin/queries";
import { DECISION_MIN, reasonLabel } from "@/lib/moderation/reports";
import { requireStaff } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Denuncias",
  robots: { index: false },
};

const STATUS = {
  open: "Abierto",
  reviewing: "En revisión",
  resolved: "Resuelto",
  dismissed: "Descartado",
} as const;

export default function ReportsPage({
  searchParams,
}: PageProps<"/[locale]/admin/reportes">) {
  return (
    <AdminPage
      title="Denuncias"
      description="Avisos sobre productos (MOD-05). Las urgentes van primero."
    >
      <Reports searchParams={searchParams} />
    </AdminPage>
  );
}

async function Reports({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/reportes">, "searchParams">) {
  await requireStaff("/admin/reportes", "moderator");
  const { ver, error, ok } = await searchParams;
  const filter = ver === "todos" ? "all" : "open";
  const [reports, appeals] = await Promise.all([
    getReports(filter),
    listAppeals(),
  ]);
  return (
    <div className="space-y-6">
      {typeof error === "string" ? (
        <Notice tone="error">{ERRORS[error] ?? ERRORS["1"]}</Notice>
      ) : null}
      {typeof ok === "string" ? <Notice>{DONE[ok] ?? DONE["1"]}</Notice> : null}
      <nav aria-label="Filtro" className="flex gap-2">
        {[
          ["open", "Pendientes", "/admin/reportes"],
          ["all", "Todas", "/admin/reportes?ver=todos"],
        ].map(([key, label, href]) => (
          <Link
            key={key}
            href={href}
            aria-current={key === filter ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm",
              key === filter
                ? "border-ring bg-card font-medium"
                : "text-muted-foreground hover:bg-muted",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {appeals.length > 0 ? <Appeals appeals={appeals} /> : null}
      {reports.length === 0 ? (
        <EmptyState
          title="No hay denuncias"
          description="Cuando alguien denuncie un producto, aparecerá aquí."
        />
      ) : (
        <ul className="divide-y rounded-2xl border">
          {reports.map((r) => (
            <Report key={r.id} report={r} />
          ))}
        </ul>
      )}
      <p className="text-muted-foreground text-sm">
        Suspender retira el producto del catálogo y bloquea su compra; quien ya
        lo compró lo conserva. La decisión se envía por correo a quien denunció
        y, si se actúa, al creador, sin decirle quién denunció. Para frenar a un
        creador reincidente, bloquéalo en Usuarios.
      </p>
    </div>
  );
}

const ERRORS: Record<string, string> = {
  "1": "No se ha podido guardar la decisión. Puede que ya estuviera decidida.",
  nota: `Explica la decisión (al menos ${DECISION_MIN} caracteres): se envía a quien denunció y al creador.`,
  suspender: "No se puede suspender un producto al descartar la denuncia.",
  permiso:
    "No puedes decidir sobre esta denuncia (no tienes el rol o el producto es tuyo).",
  "recurso-permiso":
    "Un recurso lo decide otra persona: no quien tomó la decisión ni el creador del producto.",
};

const DONE: Record<string, string> = {
  "1": "Decisión guardada.",
  suspendido: "Decisión guardada y producto suspendido.",
  levantada: "Suspensión levantada: el producto vuelve al catálogo.",
  recurso: "Recurso decidido. Quien recurrió recibe la decisión por correo.",
};

/**
 * Recursos abiertos (MOD-05): 72 horas para responder. Los decide otra
 * persona; si gana el creador se levanta la suspensión, y si gana quien
 * denunció la denuncia vuelve a revisión.
 */
function Appeals({ appeals }: { appeals: AdminAppeal[] }) {
  const now = new Date().getTime();
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Recursos pendientes</h2>
      <ul className="divide-y rounded-2xl border">
        {appeals.map((a) => {
          const late = new Date(a.due_at).getTime() < now;
          return (
            <li key={a.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <strong>
                  Denuncia #{a.report_number} · {a.artifact_title ?? "—"}
                </strong>
                <Badge variant="secondary">
                  {a.appellant_role === "creator"
                    ? "Recurre el creador"
                    : "Recurre quien denunció"}
                </Badge>
                {late ? (
                  <Badge variant="destructive">Fuera de plazo</Badge>
                ) : null}
              </div>
              <p className="text-muted-foreground text-xs">
                Motivo: {reasonLabel(a.report_reason)} · responder antes de{" "}
                {dateTime.format(new Date(a.due_at))}
                {a.suspended ? " · producto suspendido" : ""}
              </p>
              {a.report_decision ? (
                <p className="text-sm">
                  <span className="text-muted-foreground">Decisión: </span>
                  {a.report_decision}
                </p>
              ) : null}
              <p className="text-sm whitespace-pre-line">
                <span className="text-muted-foreground">Recurso: </span>
                {a.message}
              </p>
              <form action={decideAppeal} className="space-y-2">
                <input type="hidden" name="target" value={a.id} />
                <Textarea
                  name="note"
                  required
                  minLength={DECISION_MIN}
                  maxLength={2000}
                  rows={2}
                  aria-label="Motivo de la decisión sobre el recurso"
                  placeholder="Motivo (lo recibe quien recurrió)"
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" name="overturn" value="1" size="sm">
                    {a.appellant_role === "creator"
                      ? "Dar la razón (levanta la suspensión)"
                      : "Dar la razón (vuelve a revisión)"}
                  </Button>
                  <Button
                    type="submit"
                    name="overturn"
                    value="0"
                    size="sm"
                    variant="outline"
                  >
                    Mantener la decisión
                  </Button>
                </div>
              </form>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Report({ report: r }: { report: ReportRow }) {
  const pending = r.status === "open" || r.status === "reviewing";
  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">
          <span className="text-muted-foreground font-mono text-sm">
            #{r.number}
          </span>{" "}
          {r.artifact ? (
            <Link
              href={`/admin/revision/${r.artifact.id}`}
              className="hover:underline"
            >
              {r.artifact.title}
            </Link>
          ) : (
            "Producto eliminado"
          )}
        </p>
        <span className="flex flex-wrap gap-2">
          {r.urgent ? <Badge variant="destructive">Urgente</Badge> : null}
          {r.artifact?.suspendedAt ? (
            <Badge variant="outline">Suspendido</Badge>
          ) : null}
          <Badge variant={r.status === "open" ? "destructive" : "outline"}>
            {STATUS[r.status]}
          </Badge>
        </span>
      </div>
      <p className="text-sm">
        <strong>{reasonLabel(r.reason)}</strong>
        {r.details ? ` — ${r.details}` : ""}
      </p>
      <dl className="text-muted-foreground grid gap-x-4 gap-y-1 text-xs sm:grid-cols-[auto_1fr]">
        <dt>Denuncia</dt>
        <dd>
          {r.reporter
            ? `@${r.reporter}`
            : r.contactEmail
              ? `Sin cuenta · ${r.contactEmail}`
              : "Usuario eliminado"}{" "}
          · {dateTime.format(new Date(r.createdAt))}
        </dd>
        {r.versionLabel ? (
          <>
            <dt>Versión denunciada</dt>
            <dd>
              v{r.versionLabel}
              {r.versionSha256 ? (
                <span className="font-mono">
                  {" "}
                  · SHA-256 {r.versionSha256.slice(0, 16)}…
                </span>
              ) : null}
            </dd>
          </>
        ) : null}
        {r.evidenceUrl ? (
          <>
            <dt>Prueba</dt>
            <dd className="break-all">
              <a
                href={r.evidenceUrl}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="underline-offset-4 hover:underline"
              >
                {r.evidenceUrl}
              </a>
            </dd>
          </>
        ) : null}
        {r.decision ? (
          <>
            <dt>Decisión</dt>
            <dd className="text-foreground whitespace-pre-line">
              {r.decision}
              {r.decidedAt
                ? ` (${dateTime.format(new Date(r.decidedAt))})`
                : ""}
            </dd>
          </>
        ) : null}
      </dl>
      {pending ? (
        <form action={decideReport} className="space-y-2">
          <input type="hidden" name="target" value={r.id} />
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Motivo de la decisión</span>
            <Textarea
              name="note"
              rows={3}
              maxLength={2000}
              placeholder="Qué has comprobado y por qué decides así. Lo recibe quien denunció y, si se actúa, el creador."
            />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="suspend" className="size-4" />
            Suspender el producto (sale del catálogo y no se puede comprar)
          </label>
          <div className="flex flex-wrap gap-2">
            {r.status === "open" ? (
              <Button
                type="submit"
                name="status"
                value="reviewing"
                variant="outline"
                size="sm"
              >
                Marcar en revisión
              </Button>
            ) : null}
            <Button type="submit" name="status" value="resolved" size="sm">
              Hemos actuado
            </Button>
            <Button
              type="submit"
              name="status"
              value="dismissed"
              variant="outline"
              size="sm"
            >
              Descartar
            </Button>
          </div>
        </form>
      ) : null}
      {r.artifact?.suspendedAt ? (
        <form
          action={liftSuspension}
          className="flex flex-wrap items-end gap-2"
        >
          <input type="hidden" name="artifact" value={r.artifact.id} />
          <label className="min-w-64 flex-1 space-y-1 text-sm">
            <span className="font-medium">Levantar la suspensión</span>
            <Input
              name="reason"
              required
              minLength={DECISION_MIN}
              maxLength={2000}
              placeholder="Por qué vuelve al catálogo (p. ej., recurso aceptado)"
            />
          </label>
          <Button type="submit" variant="outline" size="sm">
            Levantar
          </Button>
        </form>
      ) : null}
    </li>
  );
}
