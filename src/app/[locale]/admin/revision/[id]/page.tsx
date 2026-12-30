import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  CircleXIcon,
  DownloadIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { setFeatured } from "@/app/[locale]/admin/actions";
import { AdminPage, dateTime } from "@/components/admin/admin-page";
import { FindingsList } from "@/components/dashboard/findings-list";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  canApprove,
  MANUAL_CHECKS,
  reviewChecklist,
  type Check,
} from "@/lib/admin/checklist";
import {
  getPackageRejections,
  getReviewItem,
  packageDownloadUrl,
  getVersionCompat,
  rescanVersion,
} from "@/lib/admin/queries";
import { storageUrl } from "@/lib/catalog/storage";
import { formatPrice } from "@/lib/format";
import { requireStaff } from "@/lib/supabase/session";
import {
  hasReason,
  moderationMoves,
  VERSION_STATUS_LABEL,
  versionLabel,
} from "@/lib/versions/status";
import { CompatTestForm } from "./compat-test-form";
import { ReviewForm } from "./review-form";
import { VersionMoves } from "./version-moves";

const REJECTION_STAGE = {
  validacion: "análisis del archivo",
  formato: "formato del paquete",
  montaje: "montaje del paquete final",
} as const;

const COMPAT_LABEL = {
  tested: "probado",
  failed: "falla",
  untested: "sin probar",
  stale: "caducado",
} as const;

export const metadata: Metadata = {
  title: "Revisar artefacto",
  robots: { index: false },
};

export default function ReviewItemPage({
  params,
}: PageProps<"/[locale]/admin/revision/[id]">) {
  return (
    <AdminPage title="Revisar artefacto">
      <Review params={params} />
    </AdminPage>
  );
}

const ICON = {
  ok: (
    <CheckCircle2Icon
      className="text-link size-5 shrink-0"
      strokeWidth={1.5}
      aria-label="Correcto"
    />
  ),
  warn: (
    <CircleAlertIcon
      className="size-5 shrink-0 text-amber-600"
      strokeWidth={1.5}
      aria-label="Aviso"
    />
  ),
  fail: (
    <CircleXIcon
      className="text-destructive size-5 shrink-0"
      strokeWidth={1.5}
      aria-label="Falla"
    />
  ),
};

function Checklist({ checks }: { checks: Check[] }) {
  return (
    <ul className="space-y-2">
      {checks.map((c) => (
        <li key={c.label} className="flex items-start gap-3">
          {ICON[c.state]}
          <span>
            {c.label}
            {c.detail ? (
              <span className="text-muted-foreground block text-sm">
                {c.detail}
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="whitespace-pre-wrap">{children || "—"}</dd>
    </div>
  );
}

async function Review({
  params,
}: Pick<PageProps<"/[locale]/admin/revision/[id]">, "params">) {
  await requireStaff("/admin", "moderator");
  const { id } = await params;
  const item = await getReviewItem(id);
  if (!item) notFound();

  const pending = item.versions.find((v) => v.reviewStatus === "pending");
  const current = item.versions.find((v) => v.isCurrent);
  const kind =
    item.status === "pending_review" ? "artifact" : pending ? "version" : null;
  const quarantined = item.versions.find(
    (v) => v.reviewStatus === "quarantined",
  );
  const inspected = pending ?? quarantined ?? current ?? item.versions[0];
  const [scan, downloadUrl, compat] = inspected
    ? await Promise.all([
        rescanVersion(inspected, { id: item.id, license: item.license }),
        packageDownloadUrl(inspected.filePath),
        getVersionCompat(inspected.id),
      ])
    : [null, null, []];
  const rejections = await getPackageRejections(item.id);
  const checks = reviewChecklist({
    hasPackage: Boolean(inspected),
    findings: scan?.findings ?? null,
    hashMatches: scan?.hashMatches ?? null,
    manifestOk: scan ? scan.manifestOk : undefined,
    compat: inspected
      ? {
          configured: compat.length > 0,
          tested: compat.some((c) => c.state === "tested"),
        }
      : undefined,
    hasCover: Boolean(item.coverPath),
    hasDemo: Boolean(item.demoPath),
    descriptionLength: item.descriptionMd?.trim().length ?? 0,
    priceCents: item.priceCents,
  });
  const cover = storageUrl("artifact-media", item.coverPath);

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <Link
          href="/admin"
          className="text-muted-foreground inline-flex items-center gap-1 text-sm hover:underline"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.5} aria-hidden />
          Cola de revisión
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-semibold">{item.title}</h2>
          <StatusBadge status={item.status} />
        </div>
        <p className="text-muted-foreground">
          De{" "}
          <Link
            href={`/c/${item.creator.username}`}
            className="text-link underline"
          >
            {item.creator.displayName ?? item.creator.username}
          </Link>{" "}
          (@{item.creator.username})
          {item.creator.blocked ? " · cuenta bloqueada" : ""}
          {item.status === "approved" ? (
            <>
              {" · "}
              <Link href={`/a/${item.slug}`} className="text-link underline">
                ver ficha pública
              </Link>
            </>
          ) : null}
        </p>
        {kind === "version" && pending ? (
          <p className="bg-card rounded-2xl border p-4 text-sm">
            Versión nueva {pending.version} de un artefacto publicado. Si la
            apruebas, pasa a ser la que reciben los compradores; si la rechazas,
            siguen con la {current?.version ?? "actual"}.
          </p>
        ) : null}
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-10">
          <section className="space-y-3">
            <h3 className="text-xl font-semibold">Demo</h3>
            {item.demoPath ? (
              <div className="bg-card overflow-hidden rounded-2xl border">
                <iframe
                  title={`Demo de ${item.title}`}
                  src={`/preview/borrador/${item.id}`}
                  sandbox="allow-scripts"
                  allow=""
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="h-[28rem] w-full bg-white"
                />
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">Sin demo.</p>
            )}
          </section>

          <section className="space-y-4">
            <h3 className="text-xl font-semibold">Ficha</h3>
            {cover ? (
              <Image
                src={cover}
                alt="Portada"
                width={480}
                height={300}
                className="aspect-[16/10] w-full max-w-md rounded-xl border object-cover"
              />
            ) : null}
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Frase corta">{item.tagline}</Field>
              <Field label="Categoría">{item.category}</Field>
              <Field label="Precio">
                {formatPrice(item.priceCents, item.currency)}
              </Field>
              <Field label="Licencia">
                {item.license === "commercial" ? "Comercial" : "Personal"}
              </Field>
              <Field label="Etiquetas">{item.tags.join(", ")}</Field>
              <Field label="Enlace en Claude">
                {item.claudeShareUrl ? (
                  <a
                    href={item.claudeShareUrl}
                    rel="noopener noreferrer nofollow"
                    target="_blank"
                    className="text-link break-all underline"
                  >
                    {item.claudeShareUrl}
                  </a>
                ) : null}
              </Field>
            </dl>
            <dl className="space-y-4">
              <Field label="Descripción">{item.descriptionMd}</Field>
              <Field label="Requisitos">{item.requirementsMd}</Field>
            </dl>
            {item.media.length > 0 ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {item.media.map((m, i) => {
                  const url = storageUrl("artifact-media", m.path);
                  return (
                    <li key={m.id}>
                      {m.type === "image" && url ? (
                        <Image
                          src={url}
                          alt={`Captura ${i + 1}`}
                          width={240}
                          height={150}
                          className="aspect-[16/10] rounded-xl border object-cover"
                        />
                      ) : url ? (
                        <video
                          src={url}
                          controls
                          muted
                          className="aspect-[16/10] rounded-xl border"
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>

          <section className="space-y-3">
            <h3 className="text-xl font-semibold">Versiones</h3>
            <ul className="divide-y rounded-2xl border">
              {item.versions.map((v) => (
                <li key={v.id} className="space-y-1 p-4 text-sm">
                  <p className="font-medium">
                    {v.version} · {versionLabel(v.reviewStatus, v.isCurrent)} ·{" "}
                    {v.fileName} · {Math.max(1, Math.round(v.fileSize / 1024))}{" "}
                    KB
                  </p>
                  {hasReason(v.reviewStatus) && v.rejectionReason ? (
                    <p>Motivo: {v.rejectionReason}</p>
                  ) : null}
                  <p className="text-muted-foreground font-mono text-xs break-all">
                    SHA-256 {v.sha256}
                  </p>
                  <p className="text-muted-foreground">
                    Subida el {dateTime.format(new Date(v.createdAt))}
                  </p>
                  {v.changelogMd ? (
                    <p className="whitespace-pre-wrap">{v.changelogMd}</p>
                  ) : null}
                  {v.events.length > 0 ? (
                    <details>
                      <summary className="cursor-pointer">
                        Historial de estados
                      </summary>
                      <ol className="mt-2 space-y-1">
                        {v.events.map((e) => (
                          <li key={e.id}>
                            {dateTime.format(new Date(e.at))} ·{" "}
                            {e.from ? `${VERSION_STATUS_LABEL[e.from]} → ` : ""}
                            {versionLabel(e.to, e.isCurrent)}
                            {e.reason ? ` · ${e.reason}` : ""}
                          </li>
                        ))}
                      </ol>
                    </details>
                  ) : null}
                  <VersionMoves
                    target={v.id}
                    version={v.version}
                    moves={moderationMoves(v.reviewStatus)}
                  />
                  {v.instructionsMd ? (
                    <details>
                      <summary className="cursor-pointer">
                        Instrucciones
                      </summary>
                      <p className="mt-2 whitespace-pre-wrap">
                        {v.instructionsMd}
                      </p>
                    </details>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>

          {rejections.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-xl font-semibold">Paquetes rechazados</h3>
              <p className="text-muted-foreground text-sm">
                Intentos de subida que no pasaron el análisis. El archivo no se
                guarda; quedan su huella y los motivos.
              </p>
              <ul className="divide-y rounded-2xl border">
                {rejections.map((r) => (
                  <li key={r.id} className="space-y-2 p-4 text-sm">
                    <p className="font-medium">
                      {r.fileName} ·{" "}
                      {Math.max(1, Math.round(r.fileSize / 1024))} KB ·
                      rechazado en el {REJECTION_STAGE[r.stage]}
                    </p>
                    <p className="text-muted-foreground font-mono text-xs break-all">
                      SHA-256 {r.sha256}
                    </p>
                    <p className="text-muted-foreground">
                      Subido el {dateTime.format(new Date(r.at))}
                    </p>
                    <FindingsList findings={r.findings} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="space-y-8">
          <section className="space-y-3">
            <h3 className="text-xl font-semibold">
              Comprobaciones automáticas
            </h3>
            <Checklist checks={checks} />
            {scan?.findings?.length ? (
              <FindingsList findings={scan.findings} />
            ) : null}
            {downloadUrl && inspected ? (
              <Button asChild variant="outline" size="sm">
                <a href={downloadUrl} rel="noopener noreferrer">
                  <DownloadIcon strokeWidth={1.5} aria-hidden />
                  Descargar {inspected.fileName}
                </a>
              </Button>
            ) : null}
            <p className="text-muted-foreground text-xs">
              El paquete se ha vuelto a analizar al abrir esta página.
              Descárgalo solo para revisarlo: no lo ejecutes fuera de un entorno
              aislado.
            </p>
          </section>

          {inspected && compat.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-xl font-semibold">
                Compatibilidad de la {inspected.version}
              </h3>
              <ul className="space-y-1 text-sm">
                {compat.map((c) => (
                  <li key={c.targetId}>
                    <span className="font-medium">{c.name}</span>:{" "}
                    {COMPAT_LABEL[c.state]}
                    {c.testedAt
                      ? ` · ${dateTime.format(new Date(c.testedAt))}`
                      : ""}
                    {c.notes ? ` · ${c.notes}` : ""}
                  </li>
                ))}
              </ul>
              {inspected.reviewStatus === "rejected" ||
              inspected.reviewStatus === "withdrawn" ? null : (
                <CompatTestForm
                  target={inspected.id}
                  combos={compat.map((c) => ({ id: c.targetId, name: c.name }))}
                />
              )}
            </section>
          ) : null}
          {quarantined ? (
            <p role="status" className="bg-card rounded-2xl border p-4 text-sm">
              La versión {quarantined.version} está en cuarentena. Investígala:
              libérala si es un falso positivo, recházala o retírala desde la
              lista de versiones.
            </p>
          ) : null}
          {kind ? (
            <section className="space-y-3">
              <h3 className="text-xl font-semibold">Decisión</h3>
              <ReviewForm
                kind={kind}
                target={kind === "artifact" ? item.id : pending!.id}
                manualChecks={MANUAL_CHECKS}
                approvable={canApprove(checks)}
              />
            </section>
          ) : (
            <p className="text-muted-foreground text-sm">
              No hay nada pendiente de revisar en este artefacto.
            </p>
          )}

          {item.status === "approved" ? (
            <form action={setFeatured} className="space-y-2">
              <input type="hidden" name="target" value={item.id} />
              <input
                type="hidden"
                name="value"
                value={String(!item.featured)}
              />
              <SubmitButton variant="outline">
                {item.featured ? "Quitar de Destacados" : "Añadir a Destacados"}
              </SubmitButton>
            </form>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
