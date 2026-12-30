import "server-only";
import type {
  ReconciliationException,
  ReconciliationRun,
} from "./reconciliation";
import { createHash } from "node:crypto";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { Finding } from "@/lib/upload/findings";
import { assemblePackage } from "@/lib/package/assemble";
import { MANIFEST_FILE } from "@/lib/package/manifest";
import { parseSurveySummary, type SurveySummary } from "@/lib/waitlist";
import { PACKAGE_MAX_BYTES } from "@/lib/upload/limits";
import { readZipEntries } from "@/lib/upload/zip";
import { awaitsModeration } from "@/lib/versions/status";
import { validatePackage } from "@/lib/upload/validate";

/**
 * Datos del panel de administración. Se leen con la sesión del admin: la base
 * de datos (RLS y funciones con require_admin) rechaza a cualquier otro.
 */

type Enums = Database["public"]["Enums"];

async function client() {
  const supabase = await createClient();
  if (!supabase) throw new Error("Supabase no está configurado");
  return supabase;
}

export type QueueItem = {
  kind: "artifact" | "version";
  artifactId: string;
  title: string;
  creator: string;
  version: string | null;
  /** Hay una versión apartada en cuarentena a la espera de investigarla. */
  quarantined: boolean;
  submittedAt: string;
};

/** Artefactos pendientes y versiones nuevas de artefactos ya publicados, del más antiguo al más nuevo. */
export async function getReviewQueue(): Promise<QueueItem[]> {
  const supabase = await client();
  const [artifacts, versions] = await Promise.all([
    supabase
      .from("artifacts")
      .select(
        "id, title, updated_at, creator:profiles!artifacts_creator_id_fkey (username), versions:artifact_versions (version, review_status)",
      )
      .eq("status", "pending_review")
      .order("updated_at"),
    supabase
      .from("artifact_versions")
      .select(
        "version, review_status, created_at, artifact:artifacts!inner (id, title, status, creator:profiles!artifacts_creator_id_fkey (username))",
      )
      .in("review_status", ["pending", "quarantined"])
      .eq("artifact.status", "approved")
      .order("created_at"),
  ]);
  if (artifacts.error) throw new Error(artifacts.error.message);
  if (versions.error) throw new Error(versions.error.message);
  const items: QueueItem[] = [
    ...artifacts.data.map((a) => ({
      kind: "artifact" as const,
      artifactId: a.id,
      title: a.title,
      creator: a.creator?.username ?? "",
      version:
        a.versions.find((v) => awaitsModeration(v.review_status))?.version ??
        null,
      quarantined: a.versions.some((v) => v.review_status === "quarantined"),
      submittedAt: a.updated_at,
    })),
    ...versions.data.map((v) => ({
      kind: "version" as const,
      artifactId: v.artifact.id,
      title: v.artifact.title,
      creator: v.artifact.creator?.username ?? "",
      version: v.version,
      quarantined: v.review_status === "quarantined",
      submittedAt: v.created_at,
    })),
  ];
  return items.sort((a, b) => (a.submittedAt < b.submittedAt ? -1 : 1));
}

export type ReviewVersion = {
  id: string;
  version: string;
  reviewStatus: Enums["review_status"];
  isCurrent: boolean;
  filePath: string;
  fileName: string;
  fileSize: number;
  sha256: string;
  changelogMd: string | null;
  instructionsMd: string | null;
  rejectionReason: string | null;
  createdAt: string;
  /** Historial de estados, del más antiguo al más reciente (MOD-04). */
  events: VersionEvent[];
};

export type VersionEvent = {
  id: number;
  from: Enums["review_status"] | null;
  to: Enums["review_status"];
  isCurrent: boolean;
  reason: string | null;
  at: string;
};

export type ReviewItem = {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  descriptionMd: string | null;
  category: string | null;
  tags: string[];
  priceCents: number;
  currency: Enums["currency_code"];
  license: Enums["license_type"];
  requirementsMd: string | null;
  claudeShareUrl: string | null;
  status: Enums["artifact_status"];
  featured: boolean;
  coverPath: string | null;
  demoPath: string | null;
  media: { id: string; type: "image" | "video"; path: string }[];
  creator: {
    id: string;
    username: string;
    displayName: string | null;
    blocked: boolean;
  };
  versions: ReviewVersion[];
};

function fileNameOf(path: string) {
  return path.split("/").pop()?.replace(/^\d+-/, "") ?? path;
}

export async function getReviewItem(id: string): Promise<ReviewItem | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await client();
  const { data, error } = await supabase
    .from("artifacts")
    .select(
      `id, slug, title, tagline, description_md, tags, price_cents, currency, license_type, requirements_md,
       status, featured, cover_path, demo_path,
       category:categories (name_es),
       creator:profiles!artifacts_creator_id_fkey (id, username, display_name),
       media:artifact_media (id, type, path, sort_order),
       versions:artifact_versions (id, version, review_status, is_current, file_size, sha256,
         changelog_md, rejection_reason, created_at)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const { data: events, error: eventsError } = await supabase
    .from("artifact_version_events")
    .select(
      "id, version_id, from_status, to_status, is_current, reason, created_at",
    )
    .eq("artifact_id", id)
    .order("id");
  if (eventsError) throw new Error(eventsError.message);
  // Ruta del paquete e instrucciones: no son públicas (C26), van por función.
  const [
    { data: privateFields, error: privateError },
    { data: own, error: ownError },
  ] = await Promise.all([
    supabase.rpc("version_private_fields", { artifacts: [id] }),
    supabase.rpc("artifact_private_fields", { artifacts: [id] }),
  ]);
  if (privateError) throw new Error(privateError.message);
  if (ownError) throw new Error(ownError.message);
  const privateById = new Map(privateFields.map((p) => [p.id, p]));
  // blocked_at no se puede leer de la tabla: solo a través de la función del admin.
  const { data: users } = data.creator
    ? await supabase.rpc("admin_list_users", {
        search: data.creator.username,
        max_count: 20,
      })
    : { data: [] };
  const blocked = Boolean(
    users?.find((u) => u.id === data.creator?.id)?.blocked_at,
  );
  const semver = (v: string) => v.split(".").map(Number);
  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    tagline: data.tagline,
    descriptionMd: data.description_md,
    category: data.category?.name_es ?? null,
    tags: data.tags,
    priceCents: data.price_cents,
    currency: data.currency,
    license: data.license_type,
    requirementsMd: data.requirements_md,
    claudeShareUrl: own[0]?.claude_share_url ?? null,
    status: data.status,
    featured: data.featured,
    coverPath: data.cover_path,
    demoPath: data.demo_path,
    media: [...data.media]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((m) => ({ id: m.id, type: m.type, path: m.path })),
    creator: {
      id: data.creator?.id ?? "",
      username: data.creator?.username ?? "",
      displayName: data.creator?.display_name ?? null,
      blocked,
    },
    versions: data.versions
      .map((v) => ({
        id: v.id,
        version: v.version,
        reviewStatus: v.review_status,
        isCurrent: v.is_current,
        filePath: privateById.get(v.id)?.file_path ?? "",
        fileName: fileNameOf(privateById.get(v.id)?.file_path ?? ""),
        fileSize: v.file_size,
        sha256: v.sha256,
        changelogMd: v.changelog_md,
        instructionsMd: privateById.get(v.id)?.instructions_md ?? null,
        rejectionReason: v.rejection_reason,
        createdAt: v.created_at,
        events: events
          .filter((e) => e.version_id === v.id)
          .map((e) => ({
            id: e.id,
            from: e.from_status,
            to: e.to_status,
            isCurrent: e.is_current,
            reason: e.reason,
            at: e.created_at,
          })),
      }))
      .sort((a, b) => {
        const [x, y] = [semver(a.version), semver(b.version)];
        for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return y[i] - x[i];
        return 0;
      }),
  };
}

export type Rescan = {
  findings: Finding[] | null;
  hashMatches: boolean | null;
  /** null si el paquete no lleva manifiesto (anterior a la V2.0). */
  manifestOk: boolean | null;
  kind: string | null;
};

/** Vuelve a analizar el paquete tal y como está guardado (la revisión del admin es la que cuenta). */
export async function rescanVersion(
  version: ReviewVersion,
  artifact: { id: string; license: Enums["license_type"] },
): Promise<Rescan> {
  const supabase = await client();
  const { data } = await supabase.storage
    .from("artifact-files")
    .download(version.filePath);
  if (!data || data.size > PACKAGE_MAX_BYTES)
    return { findings: null, hashMatches: null, manifestOk: null, kind: null };
  const bytes = new Uint8Array(await data.arrayBuffer());
  const result = validatePackage(version.fileName, bytes);
  const sha = createHash("sha256").update(bytes).digest("hex");
  // PKG-02: volver a montarlo debe dar exactamente el mismo ZIP.
  const hasManifest =
    result.ok &&
    result.kind === "zip" &&
    (readZipEntries(bytes)?.some((e) => e.name === MANIFEST_FILE) ?? false);
  const manifestOk = hasManifest
    ? (() => {
        const again = assemblePackage({
          bytes,
          productId: artifact.id,
          version: version.version,
          license: artifact.license,
        });
        return again.ok && again.sha256 === sha;
      })()
    : null;
  return {
    findings: result.findings,
    hashMatches: sha === version.sha256,
    manifestOk,
    kind: result.ok ? result.kind : null,
  };
}

/** Enlace temporal (5 minutos) para descargar el paquete y revisarlo a mano. */
export async function packageDownloadUrl(path: string): Promise<string | null> {
  const supabase = await client();
  const { data } = await supabase.storage
    .from("artifact-files")
    .createSignedUrl(path, 300, { download: true });
  return data?.signedUrl ?? null;
}

export type ReportRow = {
  id: string;
  number: number;
  reason: string;
  details: string | null;
  status: Enums["report_status"];
  urgent: boolean;
  evidenceUrl: string | null;
  versionLabel: string | null;
  versionSha256: string | null;
  /** Correo de quien denunció sin cuenta. Solo lo ve moderación. */
  contactEmail: string | null;
  decision: string | null;
  decidedAt: string | null;
  suspended: boolean;
  createdAt: string;
  artifact: {
    id: string;
    slug: string;
    title: string;
    status: Enums["artifact_status"];
    suspendedAt: string | null;
  } | null;
  reporter: string | null;
};

/** Denuncias (MOD-05): las urgentes primero, después las más recientes. */
export async function getReports(status: "open" | "all"): Promise<ReportRow[]> {
  const supabase = await client();
  let query = supabase
    .from("reports")
    .select(
      "id, number, reason, details, status, urgent, evidence_url, version_label, version_sha256, contact_email, decision, decided_at, suspended, created_at, artifact:artifacts (id, slug, title, status, suspended_at), reporter:profiles!reports_reporter_id_fkey (username)",
    )
    .order("urgent", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);
  if (status === "open") query = query.in("status", ["open", "reviewing"]);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data.map((r) => ({
    id: r.id,
    number: Number(r.number),
    reason: r.reason,
    details: r.details,
    status: r.status,
    urgent: r.urgent,
    evidenceUrl: r.evidence_url,
    versionLabel: r.version_label,
    versionSha256: r.version_sha256,
    contactEmail: r.contact_email,
    decision: r.decision,
    decidedAt: r.decided_at,
    suspended: r.suspended,
    createdAt: r.created_at,
    artifact: r.artifact
      ? {
          id: r.artifact.id,
          slug: r.artifact.slug,
          title: r.artifact.title,
          status: r.artifact.status,
          suspendedAt: r.artifact.suspended_at,
        }
      : null,
    reporter: r.reporter?.username ?? null,
  }));
}

export type AdminUser =
  Database["public"]["Functions"]["admin_list_users"]["Returns"][number];

export async function listUsers(search: string): Promise<AdminUser[]> {
  const supabase = await client();
  const { data, error } = await supabase.rpc("admin_list_users", {
    search: search || undefined,
    max_count: 200,
  });
  if (error) throw new Error(error.message);
  return data;
}

/** Equipo interno con sus roles (PRO-05). */
export async function listStaff() {
  const supabase = await client();
  const { data, error } = await supabase.rpc("admin_list_staff");
  if (error) throw new Error(error.message);
  return data;
}

export async function getSettings() {
  const supabase = await client();
  const { data, error } = await supabase
    .from("platform_settings")
    .select(
      "default_fee_bps, founding_fee_bps, founding_creator_limit, founding_until, updates_window_days, staff_mfa_required, sales_paused, pilot_only",
    )
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export type AuditRow = {
  id: number;
  action: string;
  entity: string;
  entityId: string | null;
  actor: string | null;
  metadata: unknown;
  createdAt: string;
};

export async function getAuditLog(limit = 100): Promise<AuditRow[]> {
  const supabase = await client();
  const { data, error } = await supabase
    .from("audit_log")
    .select(
      "id, action, entity, entity_id, metadata, created_at, actor:profiles!audit_log_actor_id_fkey (username)",
    )
    .order("id", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return data.map((r) => ({
    id: r.id,
    action: r.action,
    entity: r.entity,
    entityId: r.entity_id,
    actor: r.actor?.username ?? null,
    metadata: r.metadata,
    createdAt: r.created_at,
  }));
}

export type PublishedRow = {
  id: string;
  slug: string;
  title: string;
  featured: boolean;
  salesCount: number;
};

export async function getPublished(): Promise<PublishedRow[]> {
  const supabase = await client();
  const { data, error } = await supabase
    .from("artifacts")
    .select("id, slug, title, featured, sales_count")
    .eq("status", "approved")
    .order("featured", { ascending: false })
    .order("sales_count", { ascending: false })
    .limit(300);
  if (error) throw new Error(error.message);
  return data.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    featured: a.featured,
    salesCount: a.sales_count,
  }));
}

export type AdminCategory = {
  id: number;
  slug: string;
  name_es: string;
  name_en: string;
  icon: string | null;
  sort_order: number;
  artifact_count: number;
};

/** Categorías con cuántos artefactos tiene cada una (cualquier estado). */
export async function listCategories(): Promise<AdminCategory[]> {
  const supabase = await client();
  const { data, error } = await supabase
    .from("categories")
    // Con `artifacts(count)` haría falta leer todas las columnas, y algunas son
    // privadas (B-02).
    .select("id, slug, name_es, name_en, icon, sort_order, artifacts(id)")
    .order("sort_order")
    .order("id");
  if (error) throw new Error(error.message);
  return data.map(({ artifacts, ...c }) => ({
    ...c,
    artifact_count: artifacts.length,
  }));
}

export type AdminOrder =
  Database["public"]["Functions"]["admin_list_orders"]["Returns"][number];

export async function listOrders(search: string): Promise<AdminOrder[]> {
  const supabase = await client();
  const { data, error } = await supabase.rpc("admin_list_orders", {
    search: search || undefined,
    max_count: 200,
  });
  if (error) throw new Error(error.message);
  return data;
}

export type CompatTarget =
  Database["public"]["Tables"]["compatibility_targets"]["Row"];

export async function listCompatTargets(): Promise<CompatTarget[]> {
  const supabase = await client();
  const { data, error } = await supabase
    .from("compatibility_targets")
    .select("*")
    .order("sort_order")
    .order("client")
    .order("plan");
  if (error) throw new Error(error.message);
  return data;
}

export async function getCompatSettings() {
  const supabase = await client();
  const { data, error } = await supabase
    .from("platform_settings")
    .select("compat_max_age_days, compat_required_for_sale")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export type VersionCompat = {
  targetId: number;
  name: string;
  state: "tested" | "failed" | "untested" | "stale";
  testedAt: string | null;
  notes: string | null;
};

/** Matriz de una versión, para la revisión (POR-02, MOD-03). */
export async function getVersionCompat(
  versionId: string,
): Promise<VersionCompat[]> {
  const supabase = await client();
  const { data, error } = await supabase.rpc("version_compatibility", {
    target: versionId,
  });
  if (error) throw new Error(error.message);
  return data.map((c) => ({
    targetId: c.target_id,
    name: [c.client, c.plan, c.import_mode].filter(Boolean).join(" · "),
    state: c.state as VersionCompat["state"],
    testedAt: c.tested_at,
    notes: c.notes,
  }));
}

/* ---------- Libro contable (PAY-03, PAY-04) ---------- */

type Fn = Database["public"]["Functions"];
export type LedgerBalance = Fn["admin_ledger_balances"]["Returns"][number];
export type LedgerEntry = Fn["admin_ledger_entries"]["Returns"][number];
export type LedgerAdjustment = Fn["admin_list_adjustments"]["Returns"][number];

export async function getLedger(): Promise<{
  balances: LedgerBalance[];
  entries: LedgerEntry[];
  adjustments: LedgerAdjustment[];
}> {
  const supabase = await client();
  const [balances, entries, adjustments] = await Promise.all([
    supabase.rpc("admin_ledger_balances"),
    supabase.rpc("admin_ledger_entries", { max_count: 100 }),
    supabase.rpc("admin_list_adjustments"),
  ]);
  const error = balances.error ?? entries.error ?? adjustments.error;
  if (error) throw new Error(error.message);
  return {
    balances: balances.data ?? [],
    entries: entries.data ?? [],
    adjustments: adjustments.data ?? [],
  };
}

/* ---------- Periodos cerrados (PAY-03) ---------- */

export type LedgerPeriod = Fn["admin_ledger_periods"]["Returns"][number];
export type NextLedgerPeriod =
  Fn["admin_next_ledger_period"]["Returns"][number];

/** Meses cerrados (del más reciente) y el que toca cerrar, si ya terminó. */
export async function getLedgerPeriods(): Promise<{
  periods: LedgerPeriod[];
  next: NextLedgerPeriod | null;
}> {
  const supabase = await client();
  const [periods, next] = await Promise.all([
    supabase.rpc("admin_ledger_periods"),
    supabase.rpc("admin_next_ledger_period"),
  ]);
  const error = periods.error ?? next.error;
  if (error) throw new Error(error.message);
  return { periods: periods.data ?? [], next: next.data?.[0] ?? null };
}

/* ---------- Conciliación con Stripe (PAY-05) ---------- */

/** Incidencias vivas (en espera y abiertas) y las últimas ejecuciones. */
export async function getReconciliation(): Promise<{
  exceptions: ReconciliationException[];
  runs: ReconciliationRun[];
}> {
  const supabase = await client();
  const [exceptions, runs] = await Promise.all([
    supabase.rpc("admin_reconciliation", { only_active: true }),
    supabase.rpc("admin_reconciliation_runs", { max_count: 5 }),
  ]);
  const error = exceptions.error ?? runs.error;
  if (error) throw new Error(error.message);
  return { exceptions: exceptions.data ?? [], runs: runs.data ?? [] };
}

/* ---------- Disputas (SUP-05) ---------- */

export type AdminDispute = Fn["admin_disputes"]["Returns"][number];

/** Disputas pendientes de pruebas (por fecha límite) o también las cerradas. */
export async function listDisputes(
  onlyActive: boolean,
): Promise<AdminDispute[]> {
  const supabase = await client();
  const { data, error } = await supabase.rpc("admin_disputes", {
    only_active: onlyActive,
  });
  if (error) throw new Error(error.message);
  return data ?? [];
}

/* ---------- Devoluciones (SUP-04, SUP-05) ---------- */

export type AdminRefundOperation =
  Fn["admin_refund_operations"]["Returns"][number];

/** Devoluciones a medias: enviadas sin confirmar o sin recuperar del creador. */
export async function listRefundOperations(): Promise<AdminRefundOperation[]> {
  const supabase = await client();
  const { data, error } = await supabase.rpc("admin_refund_operations");
  if (error) throw new Error(error.message);
  return data;
}

export type AdminRefundRequest = Fn["admin_refund_requests"]["Returns"][number];

/** Solicitudes de devolución: las abiertas (por plazo) o todas las recientes. */
export async function listRefundRequests(
  onlyOpen: boolean,
): Promise<AdminRefundRequest[]> {
  const supabase = await client();
  const { data, error } = await supabase.rpc("admin_refund_requests", {
    only_open: onlyOpen,
  });
  if (error) throw new Error(error.message);
  return data;
}

/* ---------- Recursos de moderación (MOD-05) ---------- */

export type AdminAppeal = Fn["admin_report_appeals"]["Returns"][number];

export async function listAppeals(): Promise<AdminAppeal[]> {
  const supabase = await client();
  const { data, error } = await supabase.rpc("admin_report_appeals");
  if (error) throw new Error(error.message);
  return data;
}

/** Resumen anónimo de la encuesta de la lista de espera (C27 · T28). Solo el admin. */
export async function getWaitlistSurveySummary(): Promise<SurveySummary> {
  const supabase = await client();
  const { data, error } = await supabase.rpc("waitlist_survey_summary");
  if (error) throw new Error(error.message);
  return parseSurveySummary(data);
}

export type PackageRejection = {
  id: number;
  at: string;
  fileName: string;
  fileSize: number;
  sha256: string;
  stage: "validacion" | "formato" | "montaje";
  findings: Finding[];
};

/** C38 · E02: paquetes rechazados de un artefacto, del más reciente al más antiguo. */
export async function getPackageRejections(
  artifactId: string,
): Promise<PackageRejection[]> {
  const supabase = await client();
  const { data, error } = await supabase.rpc("package_rejections_for", {
    target: artifactId,
  });
  if (error) throw new Error(error.message);
  return data.map((r) => ({
    id: r.id,
    at: r.created_at,
    fileName: r.file_name,
    fileSize: r.file_size,
    sha256: r.sha256,
    stage: r.stage as PackageRejection["stage"],
    findings: Array.isArray(r.findings)
      ? (r.findings as unknown as Finding[])
      : [],
  }));
}

/* ---------- Ventas y piloto (GTM-05, TST-05) ---------- */

export async function getLaunch() {
  const supabase = await client();
  const [settings, invites] = await Promise.all([
    supabase
      .from("platform_settings")
      .select("sales_paused, pilot_only")
      .single(),
    supabase.rpc("admin_list_pilot_invites"),
  ]);
  const error = settings.error ?? invites.error;
  if (error) throw new Error(error.message);
  return {
    salesPaused: settings.data!.sales_paused,
    pilotOnly: settings.data!.pilot_only,
    invites: invites.data ?? [],
  };
}

/* ---------- Indicadores (GTM-04, ADM-01) ---------- */

export async function getWorkQueues() {
  const supabase = await client();
  const { data, error } = await supabase.rpc("admin_work_queues");
  if (error) throw new Error(error.message);
  return data;
}

/** Dinero por mes (finanzas y admin). */
export async function getFinanceKpis() {
  const supabase = await client();
  const { data, error } = await supabase.rpc("admin_finance_kpis");
  if (error) throw new Error(error.message);
  return data;
}

/** Personas, catálogo y uso (solo admin). */
export async function getBusinessKpis() {
  const supabase = await client();
  const [months, catalog] = await Promise.all([
    supabase.rpc("admin_business_kpis"),
    supabase.rpc("admin_catalog_kpis"),
  ]);
  const error = months.error ?? catalog.error;
  if (error) throw new Error(error.message);
  return { months: months.data ?? [], catalog: catalog.data![0] };
}
