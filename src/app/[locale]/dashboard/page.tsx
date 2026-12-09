import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  archiveArtifact,
  createDraft,
  deleteDraft,
  restoreArtifact,
  setWeeklySummary,
} from "@/app/[locale]/dashboard/actions";
import { ConfirmSubmit } from "@/components/dashboard/confirm-submit";
import { CopyText } from "@/components/dashboard/copy-text";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";
import {
  getMyArtifacts,
  getMyOrders,
  getPayoutStatus,
  getWeeklySummaryPref,
  isBlocked,
  type CreatorArtifact,
} from "@/lib/creator/queries";
import { siteConfig } from "@/config/site";
import { inviteUrl } from "@/lib/attribution";
import { formatPrice, formatRating } from "@/lib/format";
import { getMyReferrals } from "@/lib/growth/queries";
import { requireUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Panel de creador",
  robots: { index: false },
};

const NOTICES: Record<string, string> = {
  enviado:
    "Enviado a revisión. Te avisaremos aquí cuando esté publicado o si hay que cambiar algo.",
  borrado: "Borrador eliminado.",
  archivado:
    "Artefacto archivado. Ya no aparece en el catálogo; quien lo compró lo sigue teniendo.",
  version:
    "Versión nueva enviada a revisión. La actual sigue a la venta mientras tanto.",
};

export default function DashboardPage({
  searchParams,
}: PageProps<"/[locale]/dashboard">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

function Stat({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
    </>
  );
  return href ? (
    <Link
      href={href}
      className="bg-card hover:border-primary/40 block rounded-2xl border p-5"
    >
      {body}
    </Link>
  ) : (
    <div className="bg-card rounded-2xl border p-5">{body}</div>
  );
}

function ArtifactActions({
  a,
  pendingVersion,
}: {
  a: CreatorArtifact;
  pendingVersion: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2 md:justify-end">
      {a.status === "archived" ? (
        <form action={restoreArtifact.bind(null, a.id)}>
          <Button type="submit" variant="outline" size="sm">
            Restaurar
          </Button>
        </form>
      ) : (
        <Button asChild variant="outline" size="sm">
          <Link
            href={`/dashboard/artefactos/${a.id}`}
            aria-label={`Editar ${a.title}`}
          >
            Editar
          </Link>
        </Button>
      )}
      {a.status === "approved" ? (
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/artefactos/${a.id}/kit`}>
            Kit de lanzamiento
          </Link>
        </Button>
      ) : null}
      {a.status === "approved" && !pendingVersion ? (
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/artefactos/${a.id}/version`}>
            Nueva versión
          </Link>
        </Button>
      ) : null}
      {a.status === "draft" ? (
        <form action={deleteDraft.bind(null, a.id)}>
          <ConfirmSubmit
            variant="outline"
            size="sm"
            message={`¿Borrar «${a.title}»? Se eliminan también sus archivos.`}
          >
            Borrar
          </ConfirmSubmit>
        </form>
      ) : a.status !== "archived" ? (
        <form action={archiveArtifact.bind(null, a.id)}>
          <ConfirmSubmit
            variant="outline"
            size="sm"
            message={`¿Archivar «${a.title}»? Dejará de verse en el catálogo.`}
          >
            Archivar
          </ConfirmSubmit>
        </form>
      ) : null}
    </div>
  );
}

async function Dashboard({
  searchParams,
}: Pick<PageProps<"/[locale]/dashboard">, "searchParams">) {
  const user = await requireUser("/dashboard", ["creator", "admin"]);
  if (user.role === "creator" && !user.creatorAgreementAccepted)
    redirect("/onboarding/creador");
  const params = await searchParams;
  const [artifacts, orders, blocked, payout, weeklySummary, referrals] =
    await Promise.all([
      getMyArtifacts(),
      getMyOrders(new Date(0)),
      isBlocked(),
      getPayoutStatus(),
      getWeeklySummaryPref(),
      getMyReferrals(),
    ]);
  const invite = inviteUrl(siteConfig.url, user.username);

  const paid = orders.filter((o) => o.status === "paid");
  const byArtifact = new Map<string, { count: number; netCents: number }>();
  for (const o of paid) {
    const row = byArtifact.get(o.artifactId) ?? { count: 0, netCents: 0 };
    row.count += 1;
    row.netCents += o.netCents;
    byArtifact.set(o.artifactId, row);
  }
  const netTotal = paid.reduce((sum, o) => sum + o.netCents, 0);
  const published = artifacts.filter((a) => a.status === "approved").length;
  const rows = artifacts.map((a) => ({
    a,
    stats: byArtifact.get(a.id) ?? { count: 0, netCents: 0 },
    version: (a.versions.find((v) => v.isCurrent) ?? a.versions[0])?.version,
    pendingVersion:
      a.status === "approved" &&
      a.versions.some((v) => v.reviewStatus === "pending"),
  }));
  const notice = Object.keys(NOTICES).find((k) => params[k] === "1");

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold">Panel de creador</h1>
          <p className="text-muted-foreground mt-2">
            <Link href="/dashboard/ventas" className="text-link underline">
              Ver ventas e ingresos
            </Link>
            {" · "}
            <Link href="/dashboard/soporte" className="text-link underline">
              Casos de soporte
            </Link>
            {" · "}
            <Link href="/dashboard/promocion" className="text-link underline">
              Promoción
            </Link>
          </p>
        </div>
        {!blocked ? (
          <form action={createDraft}>
            <Button type="submit" variant="signal" size="lg">
              <PlusIcon strokeWidth={1.5} aria-hidden />
              Nuevo artefacto
            </Button>
          </form>
        ) : null}
      </div>

      {notice ? (
        <p role="status" className="bg-card rounded-2xl border p-4 text-sm">
          {NOTICES[notice]}
        </p>
      ) : null}
      {params.error ? (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
        >
          No se ha podido completar la acción. Inténtalo de nuevo.
        </p>
      ) : null}
      {blocked ? (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
        >
          Tu cuenta está bloqueada: no puedes publicar ni editar artefactos.
          Escríbenos si crees que es un error.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Publicados" value={String(published)} />
        <Stat label="Ventas" value={String(paid.length)} />
        <Stat
          label="Ingresos netos"
          value={formatPrice(netTotal, "EUR", "es-ES", "0 €")}
        />
        <Stat
          label="Cobros"
          value={
            payout?.chargesEnabled
              ? "Activos"
              : payout?.hasAccount
                ? "A medias"
                : "Sin configurar"
          }
          href="/dashboard/cobros"
        />
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Mis artefactos</h2>
        {artifacts.length === 0 ? (
          <EmptyState
            title="Aún no tienes artefactos"
            description="Pulsa «Nuevo artefacto» y sigue los cuatro pasos: archivos, detalles, precio y envío a revisión."
          />
        ) : (
          <>
            <ul className="space-y-3 md:hidden">
              {rows.map(({ a, stats, version, pendingVersion }) => (
                <li
                  key={a.id}
                  className="bg-card space-y-3 rounded-2xl border p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{a.title}</p>
                      <p className="text-muted-foreground text-sm">
                        {formatPrice(a.priceCents, a.currency)} · versión{" "}
                        {version ?? "—"}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  {pendingVersion ? (
                    <p className="text-muted-foreground text-xs">
                      Versión nueva en revisión
                    </p>
                  ) : null}
                  <p className="text-muted-foreground text-sm tabular-nums">
                    {stats.count} ventas ·{" "}
                    {formatPrice(stats.netCents, a.currency, "es-ES", "0 €")}{" "}
                    netos
                    {a.ratingCount > 0
                      ? ` · ${formatRating(a.ratingAvg)} (${a.ratingCount})`
                      : ""}
                  </p>
                  <ArtifactActions a={a} pendingVersion={pendingVersion} />
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-2xl border md:block">
              <table className="w-full text-sm">
                <caption className="sr-only">Tus artefactos</caption>
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Artefacto
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Estado
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Versión
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Ventas
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Ingresos
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      Valoración
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {artifacts.map((a) => {
                    const stats = byArtifact.get(a.id) ?? {
                      count: 0,
                      netCents: 0,
                    };
                    const current =
                      a.versions.find((v) => v.isCurrent) ?? a.versions[0];
                    const pendingVersion =
                      a.status === "approved" &&
                      a.versions.some((v) => v.reviewStatus === "pending");
                    return (
                      <tr key={a.id} className="align-middle">
                        <td className="px-4 py-3">
                          {a.status === "approved" ? (
                            <Link
                              href={`/a/${a.slug}`}
                              className="font-medium hover:underline"
                            >
                              {a.title}
                            </Link>
                          ) : (
                            <span className="font-medium">{a.title}</span>
                          )}
                          <span className="text-muted-foreground block">
                            {formatPrice(a.priceCents, a.currency)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={a.status} />
                          {pendingVersion ? (
                            <span className="text-muted-foreground block text-xs">
                              Versión nueva en revisión
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {current?.version ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {stats.count}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatPrice(
                            stats.netCents,
                            a.currency,
                            "es-ES",
                            "—",
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {a.ratingCount > 0
                            ? `${formatRating(a.ratingAvg)} (${a.ratingCount})`
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <ArtifactActions
                            a={a}
                            pendingVersion={pendingVersion}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section
        aria-labelledby="invitar-title"
        className="space-y-3 rounded-2xl border p-4"
      >
        <h2 id="invitar-title" className="font-semibold">
          Invita a otros creadores
        </h2>
        <p className="text-muted-foreground text-sm">
          Comparte tu enlace. Contamos quién llega con él. Para promocionar tu
          perfil y tus productos, tienes enlaces por canal, textos e insignia en{" "}
          <Link href="/dashboard/promocion" className="text-link underline">
            Promoción
          </Link>
          .
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <code className="bg-muted rounded px-2 py-1 text-sm break-all">
            {invite}
          </code>
          <CopyText label="Enlace de invitación" text={invite} />
        </div>
        <p className="text-sm">
          Cuentas creadas con tu enlace:{" "}
          <strong className="tabular-nums">{referrals.signups}</strong> ·
          Apuntados a la lista de espera:{" "}
          <strong className="tabular-nums">{referrals.waitlist}</strong>
        </p>
      </section>

      <section
        id="avisos"
        aria-labelledby="avisos-title"
        className="space-y-3 rounded-2xl border p-4"
      >
        <h2 id="avisos-title" className="font-semibold">
          Avisos por correo
        </h2>
        <p className="text-muted-foreground text-sm">
          Te avisamos de cada venta y de cada revisión. Además, los lunes te
          enviamos un resumen de la semana si has tenido ventas o valoraciones.
        </p>
        <form action={setWeeklySummary}>
          <input
            type="hidden"
            name="enabled"
            value={weeklySummary ? "0" : "1"}
          />
          <Button type="submit" variant="outline" size="sm">
            {weeklySummary
              ? "Desactivar el resumen semanal"
              : "Activar el resumen semanal"}
          </Button>
        </form>
      </section>
    </div>
  );
}
