import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Datos del panel del creador. Usan la sesión del usuario (RLS): cada creador
 * solo ve sus artefactos y sus ventas. No se cachean.
 */

type Status = Database["public"]["Enums"]["artifact_status"];
type ReviewStatus = Database["public"]["Enums"]["review_status"];

export type CreatorVersion = {
  id: string;
  version: string;
  reviewStatus: ReviewStatus;
  isCurrent: boolean;
  rejectionReason: string | null;
  changelogMd: string | null;
  instructionsMd: string | null;
  fileName: string;
  fileSize: number;
  createdAt: string;
};

export type CreatorMedia = {
  id: string;
  type: "image" | "video";
  path: string;
  alt: string;
  sortOrder: number;
};

export type CreatorArtifact = {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  descriptionMd: string | null;
  categoryId: number | null;
  tags: string[];
  priceCents: number;
  currency: "EUR" | "USD";
  license: "personal" | "commercial";
  requirementsMd: string | null;
  status: Status;
  rejectionReason: string | null;
  coverPath: string | null;
  demoPath: string | null;
  claudeShareUrl: string | null;
  ratingAvg: number;
  ratingCount: number;
  salesCount: number;
  publishedAt: string | null;
  updatedAt: string;
  versions: CreatorVersion[];
  media: CreatorMedia[];
};

const SELECT = `id, slug, title, tagline, description_md, category_id, tags, price_cents, currency,
  license_type, requirements_md, status, cover_path, demo_path,
  rating_avg, rating_count, sales_count, published_at, updated_at,
  versions:artifact_versions (id, version, review_status, is_current, rejection_reason, changelog_md,
    file_size, created_at),
  media:artifact_media (id, type, path, alt, sort_order)`;

type VersionRow = Omit<
  Database["public"]["Tables"]["artifact_versions"]["Row"],
  "file_path" | "instructions_md"
> & { file_path: string; instructions_md: string | null };

type Row = Database["public"]["Tables"]["artifacts"]["Row"] & {
  versions: VersionRow[];
  media: Database["public"]["Tables"]["artifact_media"]["Row"][];
};

function toArtifact(r: Row): CreatorArtifact {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    tagline: r.tagline,
    descriptionMd: r.description_md,
    categoryId: r.category_id,
    tags: r.tags,
    priceCents: r.price_cents,
    currency: r.currency,
    license: r.license_type,
    requirementsMd: r.requirements_md,
    status: r.status,
    rejectionReason: r.rejection_reason,
    coverPath: r.cover_path,
    demoPath: r.demo_path,
    claudeShareUrl: r.claude_share_url,
    ratingAvg: Number(r.rating_avg),
    ratingCount: r.rating_count,
    salesCount: r.sales_count,
    publishedAt: r.published_at,
    updatedAt: r.updated_at,
    versions: r.versions
      .map((v) => ({
        id: v.id,
        version: v.version,
        reviewStatus: v.review_status,
        isCurrent: v.is_current,
        rejectionReason: v.rejection_reason,
        changelogMd: v.changelog_md,
        instructionsMd: v.instructions_md,
        fileName:
          v.file_path.split("/").pop()?.replace(/^\d+-/, "") ?? v.file_path,
        fileSize: v.file_size,
        createdAt: v.created_at,
      }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    media: r.media
      .map((m) => ({
        id: m.id,
        type: m.type,
        path: m.path,
        alt: m.alt,
        sortOrder: m.sort_order,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

async function currentUserId() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  return id ? { supabase, id } : null;
}

/**
 * La ruta del paquete, las instrucciones, el enlace de Claude y el motivo de
 * rechazo no se leen de las tablas (C26, B-02: no son públicos). Se piden aparte.
 */
async function withPrivateFields(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  rows: Row[],
): Promise<Row[]> {
  if (rows.length === 0) return rows;
  const artifacts = rows.map((r) => r.id);
  const [versions, own] = await Promise.all([
    supabase.rpc("version_private_fields", { artifacts }),
    supabase.rpc("artifact_private_fields", { artifacts }),
  ]);
  const error = versions.error ?? own.error;
  if (error)
    throw new Error(`No se pudieron leer tus versiones: ${error.message}`);
  const byId = new Map((versions.data ?? []).map((v) => [v.id, v]));
  const ownById = new Map((own.data ?? []).map((a) => [a.id, a]));
  return rows.map((r) => ({
    ...r,
    claude_share_url: ownById.get(r.id)?.claude_share_url ?? null,
    rejection_reason: ownById.get(r.id)?.rejection_reason ?? null,
    versions: r.versions.map((v) => ({
      ...v,
      file_path: byId.get(v.id)?.file_path ?? "",
      instructions_md: byId.get(v.id)?.instructions_md ?? null,
    })),
  }));
}

export async function getMyArtifacts(): Promise<CreatorArtifact[]> {
  const session = await currentUserId();
  if (!session) return [];
  const { data, error } = await session.supabase
    .from("artifacts")
    .select(SELECT)
    .eq("creator_id", session.id)
    .order("updated_at", { ascending: false });
  if (error)
    throw new Error(`No se pudieron leer tus artefactos: ${error.message}`);
  const rows = await withPrivateFields(
    session.supabase,
    data as unknown as Row[],
  );
  return rows.map(toArtifact);
}

/** Un artefacto propio, para editarlo. null si no existe o no es tuyo. */
export async function getMyArtifact(
  id: string,
): Promise<CreatorArtifact | null> {
  const session = await currentUserId();
  if (!session || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await session.supabase
    .from("artifacts")
    .select(SELECT)
    .eq("id", id)
    .eq("creator_id", session.id)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el artefacto: ${error.message}`);
  if (!data) return null;
  const [row] = await withPrivateFields(session.supabase, [
    data as unknown as Row,
  ]);
  return toArtifact(row);
}

export type CreatorOrder = {
  id: string;
  artifactId: string;
  artifactTitle: string;
  amountCents: number;
  taxCents: number;
  feeCents: number;
  netCents: number;
  currency: "EUR" | "USD";
  status: Database["public"]["Enums"]["order_status"];
  createdAt: string;
};

/**
 * Ventas del creador desde una fecha, las más recientes primero. Solo importes,
 * fecha y estado: no llega nada de quien compró (B-04).
 */
export async function getMyOrders(since: Date): Promise<CreatorOrder[]> {
  const session = await currentUserId();
  if (!session) return [];
  const { data, error } = await session.supabase.rpc("my_sales", {
    since: since.toISOString(),
  });
  if (error)
    throw new Error(`No se pudieron leer las ventas: ${error.message}`);
  return data.map((o) => ({
    id: o.id,
    artifactId: o.artifact_id,
    artifactTitle: o.artifact_title,
    amountCents: o.amount_cents,
    taxCents: o.tax_cents,
    feeCents: o.platform_fee_cents,
    netCents: o.amount_cents - o.tax_cents - o.platform_fee_cents,
    currency: o.currency,
    status: o.status,
    createdAt: o.created_at,
  }));
}

export async function isBlocked(): Promise<boolean> {
  const supabase = await createClient();
  if (!supabase) return false;
  const { data } = await supabase.rpc("is_blocked");
  return data === true;
}

/** ¿Quiere el resumen semanal por correo? Sin preferencia guardada, sí. */
export async function getWeeklySummaryPref(): Promise<boolean> {
  const supabase = await createClient();
  if (!supabase) return true;
  const { data } = await supabase
    .from("email_prefs")
    .select("weekly_summary")
    .maybeSingle();
  return data?.weekly_summary ?? true;
}

export type PayoutStatus = {
  hasAccount: boolean;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  feeBps: number;
};

/** Estado de cobros del creador con sesión (sin datos de Stripe). */
export async function getPayoutStatus(): Promise<PayoutStatus | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc("my_payout_status").maybeSingle();
  if (!data) return null;
  return {
    hasAccount: data.has_account,
    chargesEnabled: data.charges_enabled,
    payoutsEnabled: data.payouts_enabled,
    feeBps: data.fee_bps,
  };
}

/** Saldo del creador según el libro contable (PAY-04). Importes en céntimos. */
export type LedgerSummary = {
  salesNetCents: number;
  transferredCents: number;
  recoveredCents: number;
  refundedCents: number;
  adjustmentsCents: number;
  /** Positivo: Glivik te debe; negativo: debes a Glivik. */
  balanceCents: number;
};

export async function getLedgerSummary(): Promise<LedgerSummary | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc("my_ledger_summary").maybeSingle();
  if (!data) return null;
  return {
    salesNetCents: data.sales_net_cents,
    transferredCents: data.transferred_cents,
    recoveredCents: data.recovered_cents,
    refundedCents: data.refunded_cents,
    adjustmentsCents: data.adjustments_cents,
    balanceCents: data.balance_cents,
  };
}

/** Paquete de este artefacto que se está analizando ahora (MOD-01). */
export async function getRunningPackage(
  artifactId: string,
): Promise<{ uploadId: string; name: string } | null> {
  const session = await currentUserId();
  if (!session) return null;
  const { data } = await session.supabase
    .from("package_uploads")
    .select("id, file_name")
    .eq("artifact_id", artifactId)
    .eq("creator_id", session.id)
    .in("status", ["queued", "scanning"])
    .maybeSingle();
  return data ? { uploadId: data.id, name: data.file_name } : null;
}
