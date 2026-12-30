"use server";

import { randomBytes } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import {
  BUCKET_FOR,
  isOwnPath,
  isUuid,
  uploadPath,
  type UploadPurpose,
} from "@/lib/creator/paths";
import {
  detailsSchema,
  missingForReview,
  PLACEHOLDER_TITLE,
  pricingSchema,
  slugify,
  versionSchema,
} from "@/lib/creator/schemas";
import { creatorErrorText } from "@/lib/creator/error-text";
import { readUploaded } from "@/lib/creator/storage-read";
import { QUARANTINE_BUCKET, runScan } from "@/lib/scanner/deps";
import { hasBlocking, type Finding } from "@/lib/upload/findings";
import {
  DEMO_MAX_BYTES,
  IMAGE_MAX_BYTES,
  MAX_SCREENSHOTS,
  PACKAGE_EXTENSIONS,
  PACKAGE_MAX_BYTES,
  PACKAGE_TEMPLATE_URL,
} from "@/lib/upload/limits";
import { validateDemo, validateMedia } from "@/lib/upload/validate";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/*
 * Acciones del panel del creador. Todas actúan con la sesión del usuario: la
 * base de datos (RLS y triggers) es quien decide qué puede hacer. Aquí se
 * valida la entrada y el contenido real de los archivos.
 */

type Session = {
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>;
  userId: string;
};

async function session(): Promise<Session> {
  const supabase = await createClient();
  if (!supabase) redirect("/login?error=config");
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login?next=/dashboard");
  return { supabase, userId };
}

async function ownArtifact(s: Session, artifactId: string) {
  if (!isUuid(artifactId)) return null;
  const { data } = await s.supabase
    .from("artifacts")
    .select(
      "id, status, slug, title, tagline, description_md, category_id, cover_path, demo_path, license_type",
    )
    .eq("id", artifactId)
    .eq("creator_id", s.userId)
    .maybeSingle();
  return data;
}

/** Si el artefacto estaba publicado, el catálogo debe dejar de mostrar lo viejo. */
function refreshCatalogIf(wasPublic: boolean) {
  if (wasPublic) updateTag(CATALOG_TAG);
}

/** Textos de error del panel en el idioma de quien lo usa (C9). */
const errorTexts = () => getTranslations("dashboardErrors");
type ErrorTexts = Awaited<ReturnType<typeof errorTexts>>;

function dbError(t: ErrorTexts, message: string | undefined): string {
  if (message && /permission|row-level|42501/i.test(message))
    return t("permission");
  return t("save");
}

// ---------------------------------------------------------------------------
// Borradores
// ---------------------------------------------------------------------------

export async function createDraft(): Promise<void> {
  const s = await session();
  const slug = `borrador-${randomBytes(5).toString("hex")}`;
  const { data, error } = await s.supabase
    .from("artifacts")
    .insert({ creator_id: s.userId, slug, title: PLACEHOLDER_TITLE })
    .select("id")
    .single();
  if (error || !data) redirect("/dashboard?error=draft");
  redirect(`/dashboard/artefactos/${data.id}`);
}

export async function deleteDraft(artifactId: string): Promise<void> {
  const s = await session();
  const a = await ownArtifact(s, artifactId);
  if (!a || a.status !== "draft") redirect("/dashboard?error=delete");
  // Primero la fila: si no se puede borrar, no pierde sus archivos.
  const { data: deleted } = await s.supabase
    .from("artifacts")
    .delete()
    .eq("id", artifactId)
    .select("id");
  if (!deleted?.length) redirect("/dashboard?error=delete");
  for (const bucket of [
    "artifact-files",
    "artifact-demos",
    "artifact-media",
  ] as const) {
    for (const folder of ["package", "demo", "media"]) {
      const prefix = `${s.userId}/${artifactId}/${folder}`;
      const { data: files } = await s.supabase.storage
        .from(bucket)
        .list(prefix, { limit: 100 });
      if (files?.length) {
        await s.supabase.storage
          .from(bucket)
          .remove(files.map((f) => `${prefix}/${f.name}`));
      }
    }
  }
  redirect("/dashboard?borrado=1");
}

export async function archiveArtifact(artifactId: string): Promise<void> {
  const s = await session();
  const a = await ownArtifact(s, artifactId);
  if (!a) redirect("/dashboard");
  await s.supabase
    .from("artifacts")
    .update({ status: "archived" })
    .eq("id", artifactId);
  refreshCatalogIf(a.status === "approved");
  redirect("/dashboard?archivado=1");
}

/** Un artefacto archivado vuelve como borrador: hay que enviarlo otra vez a revisión. */
export async function restoreArtifact(artifactId: string): Promise<void> {
  const s = await session();
  const a = await ownArtifact(s, artifactId);
  if (!a || a.status !== "archived") redirect("/dashboard");
  await s.supabase
    .from("artifacts")
    .update({ status: "draft" })
    .eq("id", artifactId);
  redirect(`/dashboard/artefactos/${artifactId}`);
}

// ---------------------------------------------------------------------------
// Subidas: el servidor elige la ruta y firma la subida; el navegador sube el
// archivo directamente a Supabase. Las imágenes y la demo se validan al
// terminar; los paquetes van a cuarentena y se analizan aparte (MOD-01).
// ---------------------------------------------------------------------------

const MAX_BYTES: Record<UploadPurpose, number> = {
  package: PACKAGE_MAX_BYTES,
  demo: DEMO_MAX_BYTES,
  cover: IMAGE_MAX_BYTES,
  screenshot: IMAGE_MAX_BYTES,
};

type MediaPurpose = Exclude<UploadPurpose, "package">;

export type PrepareResult =
  { ok: true; signedUrl: string; path: string } | { ok: false; error: string };

function sizeError(
  t: ErrorTexts,
  purpose: UploadPurpose,
  size: number,
): string | null {
  const max = MAX_BYTES[purpose];
  return Number.isInteger(size) && size > 0 && size <= max
    ? null
    : t("tooBig", { mb: Math.round(max / 1048576) });
}

export async function prepareUpload(input: {
  artifactId: string;
  purpose: MediaPurpose;
  fileName: string;
  size: number;
}): Promise<PrepareResult> {
  const s = await session();
  const t = await errorTexts();
  if (!(await limitByUser(RATE_LIMITS.upload, s.userId)))
    return { ok: false, error: t("rateLimit") };
  const a = await ownArtifact(s, input.artifactId);
  if (!a) return { ok: false, error: t("notFound") };
  if (!Object.hasOwn(BUCKET_FOR, input.purpose))
    return { ok: false, error: t("badType") };
  const tooBig = sizeError(t, input.purpose, input.size);
  if (tooBig) return { ok: false, error: tooBig };
  if (input.purpose === "demo" && !/\.html?$/i.test(input.fileName)) {
    return { ok: false, error: t("demoHtml") };
  }
  const path = uploadPath({
    userId: s.userId,
    artifactId: input.artifactId,
    purpose: input.purpose,
    fileName: input.fileName,
  });
  const { data, error } = await s.supabase.storage
    .from(BUCKET_FOR[input.purpose])
    .createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: dbError(t, error?.message) };
  return { ok: true, signedUrl: data.signedUrl, path: data.path };
}

export type FinalizeResult =
  | { ok: true; findings: Finding[] }
  | { ok: false; error: string; findings?: Finding[] };

export async function finalizeUpload(input: {
  artifactId: string;
  purpose: MediaPurpose;
  path: string;
}): Promise<FinalizeResult> {
  const s = await session();
  const t = await errorTexts();
  const a = await ownArtifact(s, input.artifactId);
  if (
    !a ||
    !Object.hasOwn(BUCKET_FOR, input.purpose) ||
    !isOwnPath(input.path, s.userId, input.artifactId, input.purpose)
  ) {
    return { ok: false, error: t("badFile") };
  }
  const bucket = BUCKET_FOR[input.purpose];
  const discard = async () => {
    await s.supabase.storage.from(bucket).remove([input.path]);
  };
  const bytes = await readUploaded(
    bucket,
    input.path,
    MAX_BYTES[input.purpose],
  );
  if (!bytes) {
    await discard();
    return { ok: false, error: t("unreadable") };
  }

  const result =
    input.purpose === "demo"
      ? validateDemo(bytes)
      : validateMedia(bytes, input.purpose === "screenshot");
  if (!result.ok || hasBlocking(result.findings)) {
    await discard();
    return { ok: false, error: t("rejected"), findings: result.findings };
  }

  if (input.purpose === "demo" || input.purpose === "cover") {
    const previous = input.purpose === "demo" ? a.demo_path : a.cover_path;
    const { error } = await s.supabase
      .from("artifacts")
      .update(
        input.purpose === "demo"
          ? { demo_path: input.path }
          : { cover_path: input.path },
      )
      .eq("id", input.artifactId);
    if (error) {
      await discard();
      return { ok: false, error: dbError(t, error.message) };
    }
    if (previous && previous !== input.path)
      await s.supabase.storage.from(bucket).remove([previous]);
  } else {
    const { count } = await s.supabase
      .from("artifact_media")
      .select("id", { count: "exact", head: true })
      .eq("artifact_id", input.artifactId);
    if ((count ?? 0) >= MAX_SCREENSHOTS) {
      await discard();
      return {
        ok: false,
        error: t("maxScreenshots", { max: MAX_SCREENSHOTS }),
      };
    }
    const { error } = await s.supabase.from("artifact_media").insert({
      artifact_id: input.artifactId,
      type: result.kind.startsWith("video/") ? "video" : "image",
      path: input.path,
      sort_order: count ?? 0,
    });
    if (error) {
      await discard();
      return { ok: false, error: dbError(t, error.message) };
    }
  }
  refreshCatalogIf(a.status === "approved");
  return { ok: true, findings: result.findings };
}

// ---------------------------------------------------------------------------
// Paquetes (MOD-01): cuarentena, análisis aislado y resultado.
// ---------------------------------------------------------------------------

export type PreparePackageResult =
  | { ok: true; signedUrl: string; uploadId: string }
  | { ok: false; error: string };

export async function preparePackageUpload(input: {
  artifactId: string;
  fileName: string;
  size: number;
  /** Huella que calcula el navegador, para comprobar que llega lo mismo. */
  sha256: string;
  /** Solo para una versión nueva de un artefacto ya publicado. */
  version?: { version: string; changelogMd: string; instructionsMd?: string };
}): Promise<PreparePackageResult> {
  const s = await session();
  const t = await errorTexts();
  if (!(await limitByUser(RATE_LIMITS.upload, s.userId)))
    return { ok: false, error: t("rateLimit") };
  if (!(await ownArtifact(s, input.artifactId)))
    return { ok: false, error: t("notFound") };
  const tooBig = sizeError(t, "package", input.size);
  if (tooBig) return { ok: false, error: tooBig };
  const lower = input.fileName.toLowerCase();
  if (!PACKAGE_EXTENSIONS.some((e) => lower.endsWith(e)))
    return { ok: false, error: t("packageZip", { url: PACKAGE_TEMPLATE_URL }) };
  if (!/^[0-9a-f]{64}$/.test(input.sha256))
    return { ok: false, error: t("badFile") };
  const version = input.version ? versionSchema.safeParse(input.version) : null;
  if (version && !version.success) {
    const code = version.error.issues[0]?.message;
    return {
      ok: false,
      error: code
        ? creatorErrorText(await getTranslations("creatorErrors"), code)
        : t("badVersion"),
    };
  }
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: t("save") };

  const { data, error } = await s.supabase.rpc("create_package_upload", {
    target: input.artifactId,
    file_name: input.fileName.trim(),
    file_size: input.size,
    sha256: input.sha256,
    new_version: version?.data.version,
    changelog_md: version?.data.changelogMd ?? t("firstVersion"),
    instructions_md: version?.data.instructionsMd ?? undefined,
  });
  const upload = data?.[0];
  if (error || !upload) {
    const text =
      error?.code === "23514" && version
        ? t("versionNotHigher", { version: version.data.version })
        : error?.code === "22023"
          ? t("alreadyPublished")
          : error?.code === "54000"
            ? t("rateLimit")
            : dbError(t, error?.message);
    return { ok: false, error: text };
  }
  // La cuarentena no admite escrituras con la sesión: firma el servidor.
  const signed = await admin.storage
    .from(QUARANTINE_BUCKET)
    .createSignedUploadUrl(upload.upload_path);
  if (signed.error || !signed.data) return { ok: false, error: t("save") };
  return {
    ok: true,
    signedUrl: signed.data.signedUrl,
    uploadId: upload.upload_id,
  };
}

export type PackageStatus =
  | { state: "working" }
  | { state: "done"; findings: Finding[] }
  | { state: "error"; error: string; findings?: Finding[] };

/** El navegador terminó de subir: el paquete entra en la cola de análisis. */
export async function finalizePackageUpload(
  uploadId: string,
): Promise<PackageStatus> {
  const s = await session();
  const t = await errorTexts();
  if (!isUuid(uploadId)) return { state: "error", error: t("badFile") };
  const { error } = await s.supabase.rpc("finalize_package_upload", {
    upload: uploadId,
  });
  if (error)
    return {
      state: "error",
      error:
        error.code === "P0002"
          ? t("unreadable")
          : error.code === "55006"
            ? t("scanRunning")
            : dbError(t, error.message),
    };
  return packageUploadStatus(uploadId);
}

/** Cómo va el análisis. Si toca (re)intentarlo, lo pone en marcha. */
export async function packageUploadStatus(
  uploadId: string,
): Promise<PackageStatus> {
  const s = await session();
  const t = await errorTexts();
  if (!isUuid(uploadId)) return { state: "error", error: t("badFile") };
  const { data: u, error } = await s.supabase
    .from("package_uploads")
    .select("status, rejection_stage, findings, next_attempt_at, locked_until")
    .eq("id", uploadId)
    .maybeSingle();
  // Un corte puntual de la consulta no da por perdido el análisis.
  if (error) return { state: "working" };
  if (!u) return { state: "error", error: t("notFound") };
  const findings = u.findings as unknown as Finding[];
  switch (u.status) {
    case "queued":
    case "scanning": {
      const due = u.status === "queued" ? u.next_attempt_at : u.locked_until;
      if (due && Date.parse(due) <= Date.now()) after(() => runScan(uploadId));
      return { state: "working" };
    }
    case "scanned":
      return { state: "done", findings };
    case "rejected":
      return {
        state: "error",
        error:
          u.rejection_stage === "formato"
            ? t("packageV2", { url: PACKAGE_TEMPLATE_URL })
            : u.rejection_stage === "montaje"
              ? t("packageRejected")
              : t("rejected"),
        findings,
      };
    case "failed":
      return { state: "error", error: t("scanFailed") };
    default:
      return { state: "error", error: t("unreadable") };
  }
}

export async function removeMedia(
  artifactId: string,
  mediaId: string,
): Promise<{ ok: boolean }> {
  const s = await session();
  const a = await ownArtifact(s, artifactId);
  if (!a || !isUuid(mediaId)) return { ok: false };
  const { data } = await s.supabase
    .from("artifact_media")
    .delete()
    .eq("id", mediaId)
    .eq("artifact_id", artifactId)
    .select("path")
    .maybeSingle();
  if (data?.path)
    await s.supabase.storage.from("artifact-media").remove([data.path]);
  refreshCatalogIf(a.status === "approved");
  return { ok: Boolean(data) };
}

export async function removeDemo(artifactId: string): Promise<{ ok: boolean }> {
  const s = await session();
  const a = await ownArtifact(s, artifactId);
  if (!a?.demo_path) return { ok: false };
  const { error } = await s.supabase
    .from("artifacts")
    .update({ demo_path: null })
    .eq("id", artifactId);
  if (error) return { ok: false };
  await s.supabase.storage.from("artifact-demos").remove([a.demo_path]);
  refreshCatalogIf(a.status === "approved");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Detalles y precio (autoguardado)
// ---------------------------------------------------------------------------

export type SaveResult =
  | { ok: true; savedAt: string; status: string }
  | { ok: false; error?: string; fieldErrors?: Record<string, string> };

function fieldErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? "form");
    out[key] ??= i.message;
  }
  return out;
}

export async function saveDetails(
  artifactId: string,
  input: Record<string, string>,
): Promise<SaveResult> {
  const s = await session();
  const t = await errorTexts();
  const a = await ownArtifact(s, artifactId);
  if (!a) return { ok: false, error: t("notFound") };
  const parsed = detailsSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  const { data, error } = await s.supabase
    .from("artifacts")
    .update({
      title: d.title,
      tagline: d.tagline,
      description_md: d.descriptionMd,
      category_id: d.categoryId,
      tags: d.tags,
      requirements_md: d.requirementsMd,
      claude_share_url: d.claudeShareUrl,
    })
    .eq("id", artifactId)
    .select("status, updated_at")
    .single();
  if (error || !data) return { ok: false, error: dbError(t, error?.message) };
  // Las instrucciones viven en la versión pendiente (la que se va a revisar).
  await s.supabase
    .from("artifact_versions")
    .update({ instructions_md: d.instructionsMd })
    .eq("artifact_id", artifactId)
    .eq("review_status", "pending");
  refreshCatalogIf(a.status === "approved" && data.status !== "approved");
  return { ok: true, savedAt: data.updated_at, status: data.status };
}

export async function savePricing(
  artifactId: string,
  input: Record<string, string>,
): Promise<SaveResult> {
  const s = await session();
  const t = await errorTexts();
  const a = await ownArtifact(s, artifactId);
  if (!a) return { ok: false, error: t("notFound") };
  const parsed = pricingSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, fieldErrors: fieldErrors(parsed.error.issues) };
  const { data, error } = await s.supabase
    .from("artifacts")
    .update({
      price_cents: parsed.data.price,
      currency: parsed.data.currency,
      license_type: parsed.data.license,
    })
    .eq("id", artifactId)
    .select("status, updated_at")
    .single();
  if (error || !data) return { ok: false, error: dbError(t, error?.message) };
  refreshCatalogIf(a.status === "approved");
  return { ok: true, savedAt: data.updated_at, status: data.status };
}

// ---------------------------------------------------------------------------
// Enviar a revisión
// ---------------------------------------------------------------------------

export async function submitForReview(
  artifactId: string,
): Promise<{ ok: false; missing: string[] } | never> {
  const s = await session();
  const a = await ownArtifact(s, artifactId);
  if (!a) redirect("/dashboard");
  const { count } = await s.supabase
    .from("artifact_versions")
    .select("id", { count: "exact", head: true })
    .eq("artifact_id", artifactId)
    .in("review_status", ["pending", "approved", "superseded"]);
  const missing = missingForReview({
    title: a.title,
    tagline: a.tagline,
    descriptionMd: a.description_md,
    categoryId: a.category_id,
    coverPath: a.cover_path,
    hasPackage: (count ?? 0) > 0,
  });
  if (missing.length) return { ok: false, missing };

  // La URL definitiva sale del título; si ya existe, se añade un número.
  const base = slugify(a.title);
  let slug = a.slug.startsWith("borrador-") ? base : a.slug;
  for (let n = 2; n < 50; n++) {
    const { error } = await s.supabase
      .from("artifacts")
      .update({ slug, status: "pending_review" })
      .eq("id", artifactId);
    if (!error) {
      refreshCatalogIf(a.status === "approved");
      redirect("/dashboard?enviado=1");
    }
    if (error.code !== "23505")
      return {
        ok: false,
        missing: [dbError(await errorTexts(), error.message)],
      };
    slug = `${base}-${n}`;
  }
  return {
    ok: false,
    missing: [(await errorTexts())("slug")],
  };
}

/** Activar o desactivar el resumen semanal por correo. */
export async function setWeeklySummary(formData: FormData): Promise<void> {
  const enabled = formData.get("enabled") === "1";
  const supabase = await createClient();
  if (!supabase) return;
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return;
  const { data: updated } = await supabase
    .from("email_prefs")
    .update({ weekly_summary: enabled })
    .eq("user_id", userId)
    .select("user_id");
  if (!updated?.length)
    await supabase
      .from("email_prefs")
      .insert({ user_id: userId, weekly_summary: enabled });
  refresh();
}
