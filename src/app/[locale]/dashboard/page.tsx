import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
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
import { SubmitButton } from "@/components/ui/submit-button";
import { localePath } from "@/lib/i18n/redirect";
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
import { formatPrice, formatRating, formatSignedPrice } from "@/lib/format";
import { getMyReferrals } from "@/lib/growth/queries";
import { intlLocale, toLocale } from "@/lib/i18n/locale";
import { requireUser } from "@/lib/supabase/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dashboard">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "dashboard",
  });
  return { title: t("title"), robots: { index: false } };
}

const NOTICES = ["enviado", "borrado", "archivado", "version"] as const;

type T = Awaited<ReturnType<typeof getTranslations<"dashboard">>>;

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
  t,
}: {
  a: CreatorArtifact;
  pendingVersion: boolean;
  t: T;
}) {
  return (
    <div className="flex flex-wrap gap-2 md:justify-end">
      {a.status === "archived" ? (
        <form action={restoreArtifact.bind(null, a.id)}>
          <SubmitButton variant="outline" size="sm">
            {t("actions.restore")}
          </SubmitButton>
        </form>
      ) : (
        <Button asChild variant="outline" size="sm">
          <Link
            href={`/dashboard/artefactos/${a.id}`}
            aria-label={t("actions.editLabel", { title: a.title })}
          >
            {t("actions.edit")}
          </Link>
        </Button>
      )}
      {a.status === "approved" ? (
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/artefactos/${a.id}/kit`}>
            {t("actions.kit")}
          </Link>
        </Button>
      ) : null}
      {a.status === "approved" && !pendingVersion ? (
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/artefactos/${a.id}/version`}>
            {t("actions.newVersion")}
          </Link>
        </Button>
      ) : null}
      {a.status === "draft" ? (
        <form action={deleteDraft.bind(null, a.id)}>
          <ConfirmSubmit
            variant="outline"
            size="sm"
            message={t("actions.deleteConfirm", { title: a.title })}
          >
            {t("actions.delete")}
          </ConfirmSubmit>
        </form>
      ) : a.status !== "archived" ? (
        <form action={archiveArtifact.bind(null, a.id)}>
          <ConfirmSubmit
            variant="outline"
            size="sm"
            message={t("actions.archiveConfirm", { title: a.title })}
          >
            {t("actions.archive")}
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
    redirect((await localePath())("/onboarding/creador"));
  const params = await searchParams;
  const [t, locale] = await Promise.all([
    getTranslations("dashboard"),
    getLocale(),
  ]);
  const nf = intlLocale(toLocale(locale));
  const zero = formatSignedPrice(0, "EUR", nf);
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
  const notice = NOTICES.find((k) => params[k] === "1");

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold">{t("title")}</h1>
          <p className="text-muted-foreground mt-2">
            <Link href="/dashboard/ventas" className="text-link underline">
              {t("links.sales")}
            </Link>
            {" · "}
            <Link href="/dashboard/soporte" className="text-link underline">
              {t("links.support")}
            </Link>
            {" · "}
            <Link href="/dashboard/promocion" className="text-link underline">
              {t("links.promotion")}
            </Link>
          </p>
        </div>
        {!blocked ? (
          <form action={createDraft}>
            <SubmitButton variant="signal" size="lg">
              <PlusIcon strokeWidth={1.5} aria-hidden />
              {t("newArtifact")}
            </SubmitButton>
          </form>
        ) : null}
      </div>

      {notice ? (
        <p role="status" className="bg-card rounded-2xl border p-4 text-sm">
          {t(`notices.${notice}`)}
        </p>
      ) : null}
      {params.error ? (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
        >
          {t("actionError")}
        </p>
      ) : null}
      {blocked ? (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
        >
          {t("blocked")}
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label={t("stats.published")} value={String(published)} />
        <Stat label={t("stats.sales")} value={String(paid.length)} />
        <Stat
          label={t("stats.net")}
          value={formatPrice(netTotal, "EUR", nf, zero)}
        />
        <Stat
          label={t("stats.payouts")}
          value={
            payout?.chargesEnabled
              ? t("stats.payoutsOn")
              : payout?.hasAccount
                ? t("stats.payoutsHalf")
                : t("stats.payoutsOff")
          }
          href="/dashboard/cobros"
        />
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">{t("mine")}</h2>
        {artifacts.length === 0 ? (
          <EmptyState title={t("emptyTitle")} description={t("emptyLead")} />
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
                        {formatPrice(a.priceCents, a.currency, nf, t("free"))} ·{" "}
                        {t("version", { version: version ?? "—" })}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  {pendingVersion ? (
                    <p className="text-muted-foreground text-xs">
                      {t("pendingVersion")}
                    </p>
                  ) : null}
                  <p className="text-muted-foreground text-sm tabular-nums">
                    {t("rowStats", {
                      count: stats.count,
                      net: formatPrice(stats.netCents, a.currency, nf, zero),
                    })}
                    {a.ratingCount > 0
                      ? ` · ${formatRating(a.ratingAvg, nf)} (${a.ratingCount})`
                      : ""}
                  </p>
                  <ArtifactActions
                    a={a}
                    pendingVersion={pendingVersion}
                    t={t}
                  />
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-2xl border md:block">
              <table className="w-full text-sm">
                <caption className="sr-only">{t("table.caption")}</caption>
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("table.artifact")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("table.status")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      {t("table.version")}
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      {t("table.sales")}
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      {t("table.revenue")}
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium"
                    >
                      {t("table.rating")}
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      <span className="sr-only">{t("table.actions")}</span>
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
                            {formatPrice(
                              a.priceCents,
                              a.currency,
                              nf,
                              t("free"),
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={a.status} />
                          {pendingVersion ? (
                            <span className="text-muted-foreground block text-xs">
                              {t("pendingVersion")}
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
                          {formatPrice(stats.netCents, a.currency, nf, "—")}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {a.ratingCount > 0
                            ? `${formatRating(a.ratingAvg, nf)} (${a.ratingCount})`
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <ArtifactActions
                            a={a}
                            pendingVersion={pendingVersion}
                            t={t}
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
          {t("invite.title")}
        </h2>
        <p className="text-muted-foreground text-sm">
          {t.rich("invite.lead", {
            link: (chunks) => (
              <Link href="/dashboard/promocion" className="text-link underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <code className="bg-muted rounded px-2 py-1 text-sm break-all">
            {invite}
          </code>
          <CopyText label={t("invite.copyLabel")} text={invite} />
        </div>
        <p className="text-sm">
          {t("invite.signups")}{" "}
          <strong className="tabular-nums">{referrals.signups}</strong> ·{" "}
          {t("invite.waitlist")}{" "}
          <strong className="tabular-nums">{referrals.waitlist}</strong>
        </p>
      </section>

      <section
        id="avisos"
        aria-labelledby="avisos-title"
        className="space-y-3 rounded-2xl border p-4"
      >
        <h2 id="avisos-title" className="font-semibold">
          {t("emails.title")}
        </h2>
        <p className="text-muted-foreground text-sm">{t("emails.lead")}</p>
        <form action={setWeeklySummary}>
          <input
            type="hidden"
            name="enabled"
            value={weeklySummary ? "0" : "1"}
          />
          <SubmitButton variant="outline" size="sm">
            {weeklySummary ? t("emails.off") : t("emails.on")}
          </SubmitButton>
        </form>
      </section>
    </div>
  );
}
