"use server";

import { randomBytes } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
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
  nextVersion,
  PLACEHOLDER_TITLE,
  pricingSchema,
  slugify,
  versionSchema,
} from "@/lib/creator/schemas";
import { creatorErrorText } from "@/lib/creator/error-text";
import { readUploaded } from "@/lib/creator/storage-read";
import { assemblePackage } from "@/lib/package/assemble";
import { wasPublished } from "@/lib/versions/status";
import { hasBlocking, type Finding } from "@/lib/upload/findings";
import { rejectionArgs, type RejectionStage } from "@/lib/upload/rejections";
import {
  DEMO_MAX_BYTES,
  IMAGE_MAX_BYTES,
  MAX_SCREENSHOTS,
  PACKAGE_EXTENSIONS,
  PACKAGE_MAX_BYTES,
  PACKAGE_TEMPLATE_URL,
} from "@/lib/upload/limits";
import {
  validateDemo,
  validateMedia,
  validatePackage,
} from "@/lib/upload/validate";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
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

/**
 * C38 · E02: deja constancia de un paquete rechazado (huella, paso y avisos).
 * Si el registro falla, el rechazo sigue adelante: no se bloquea al creador.
 */
async function recordRejection(
  s: Session,
  input: { artifactId: string; fileName: string },
  bytes: Uint8Array,
  stage: RejectionStage,
  findings: readonly Finding[],
): Promise<void> {
  const { error } = await s.supabase.rpc(
    "record_package_rejection",
    rejectionArgs({
      artifactId: input.artifactId,
      fileName: input.fileName,
      bytes,
      stage,
      findings,
    }),
  );
  if (error) console.error("[package-rejection]", error.message);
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
  // Primero los archivos (las reglas de Storage solo dejan borrar los propios).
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
  await s.supabase.from("artifacts").delete().eq("id", artifactId);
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
// archivo directamente a Supabase; luego el servidor lo valida y lo registra.
// ---------------------------------------------------------------------------

const MAX_BYTES: Record<UploadPurpose, number> = {
  package: PACKAGE_MAX_BYTES,
  demo: DEMO_MAX_BYTES,
  cover: IMAGE_MAX_BYTES,
  screenshot: IMAGE_MAX_BYTES,
};

export type PrepareResult =
  { ok: true; signedUrl: string; path: string } | { ok: false; error: string };

export async function prepareUpload(input: {
  artifactId: string;
  purpose: UploadPurpose;
  fileName: string;
  size: number;
  version?: string;
}): Promise<PrepareResult> {
  const s = await session();
  const t = await errorTexts();
  if (!(await limitByUser(RATE_LIMITS.upload, s.userId)))
    return { ok: false, error: t("rateLimit") };
  const a = await ownArtifact(s, input.artifactId);
  if (!a) return { ok: false, error: t("notFound") };
  if (!(input.purpose in BUCKET_FOR)) return { ok: false, error: t("badType") };
  if (
    !Number.isFinite(input.size) ||
    input.size <= 0 ||
    input.size > MAX_BYTES[input.purpose]
  ) {
    return {
      ok: false,
      error: t("tooBig", {
        mb: Math.round(MAX_BYTES[input.purpose] / 1048576),
      }),
    };
  }
  const lower = input.fileName.toLowerCase();
  if (
    input.purpose === "package" &&
    !PACKAGE_EXTENSIONS.some((e) => lower.endsWith(e))
  ) {
    return {
      ok: false,
      error: t("packageZip", { url: PACKAGE_TEMPLATE_URL }),
    };
  }
  if (input.purpose === "demo" && !/\.html?$/.test(lower)) {
    return { ok: false, error: t("demoHtml") };
  }
  if (
    input.purpose === "package" &&
    input.version &&
    !versionSchema.shape.version.safeParse(input.version).success
  ) {
    return { ok: false, error: t("badVersion") };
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
  purpose: UploadPurpose;
  path: string;
  fileName: string;
  /** Solo para una versión nueva de un artefacto ya publicado. */
  version?: { version: string; changelogMd: string; instructionsMd?: string };
}): Promise<FinalizeResult> {
  const s = await session();
  const t = await errorTexts();
  const a = await ownArtifact(s, input.artifactId);
  if (!a || !isOwnPath(input.path, s.userId, input.artifactId, input.purpose)) {
    return { ok: false, error: t("badFile") };
  }
  const bucket = BUCKET_FOR[input.purpose];
  const discard = async () => {
    await s.supabase.storage.from(bucket).remove([input.path]);
  };
  const bytes = await readUploaded(
    s.supabase,
    bucket,
    input.path,
    MAX_BYTES[input.purpose],
  );
  if (!bytes) {
    await discard();
    return {
      ok: false,
      error: t("unreadable"),
    };
  }

  const result =
    input.purpose === "package"
      ? validatePackage(input.fileName, bytes)
      : input.purpose === "demo"
        ? validateDemo(bytes)
        : validateMedia(bytes, input.purpose === "screenshot");
  if (!result.ok || hasBlocking(result.findings)) {
    await discard();
    if (input.purpose === "package")
      await recordRejection(s, input, bytes, "validacion", result.findings);
    return {
      ok: false,
      error: t("rejected"),
      findings: result.findings,
    };
  }

  if (input.purpose === "package" && result.kind !== "zip") {
    await discard();
    await recordRejection(s, input, bytes, "formato", [
      {
        code: "package-not-zip",
        severity: "block",
        message:
          "El paquete tiene que ser un .zip con el formato de la plantilla.",
      },
    ]);
    return {
      ok: false,
      error: t("packageV2", { url: PACKAGE_TEMPLATE_URL }),
    };
  }

  const wasPublic = a.status === "approved";
  let findings: Finding[] = result.findings;
  if (input.purpose === "package") {
    let version: string;
    let changelogMd: string | null = t("firstVersion");
    let instructionsMd: string | null = null;
    if (input.version) {
      const parsed = versionSchema.safeParse(input.version);
      if (!parsed.success) {
        await discard();
        const code = parsed.error.issues[0]?.message;
        return {
          ok: false,
          error: code
            ? creatorErrorText(await getTranslations("creatorErrors"), code)
            : t("badVersion"),
        };
      }
      ({ version, changelogMd, instructionsMd } = parsed.data);
    } else {
      // En un borrador, subir otro paquete sustituye al pendiente.
      const { data: listed } = await s.supabase
        .from("artifact_versions")
        .select("id, version, review_status")
        .eq("artifact_id", input.artifactId);
      // Ruta e instrucciones no son públicas (C26): se piden aparte.
      const { data: privateFields } = await s.supabase.rpc(
        "version_private_fields",
        { artifacts: [input.artifactId] },
      );
      const existing = (listed ?? []).map((v) => {
        const p = privateFields?.find((x) => x.id === v.id);
        return {
          ...v,
          file_path: p?.file_path ?? "",
          instructions_md: p?.instructions_md ?? null,
        };
      });
      if (existing?.some((v) => wasPublished(v.review_status))) {
        await discard();
        return {
          ok: false,
          error: t("alreadyPublished"),
        };
      }
      for (const v of existing ?? []) {
        if (v.review_status !== "pending") continue;
        instructionsMd = instructionsMd ?? v.instructions_md;
        await s.supabase.from("artifact_versions").delete().eq("id", v.id);
        if (v.file_path)
          await s.supabase.storage.from(bucket).remove([v.file_path]);
      }
      // Si hubo versiones rechazadas, en cuarentena o retiradas, la nueva
      // lleva el número siguiente: un número usado no se reutiliza (PKG-04).
      version = nextVersion(
        (existing ?? [])
          .filter((v) => v.review_status !== "pending")
          .map((v) => v.version),
      );
    }
    // PKG-02: Glivik genera el manifiesto definitivo y el ZIP exacto que
    // recibirá el comprador; ese ZIP sustituye al subido.
    const assembled = assemblePackage({
      bytes,
      productId: input.artifactId,
      version,
      license: a.license_type,
    });
    findings = [...result.findings, ...assembled.findings];
    if (!assembled.ok) {
      await discard();
      await recordRejection(s, input, bytes, "montaje", findings);
      return { ok: false, error: t("packageRejected"), findings };
    }
    const { error: uploadError } = await s.supabase.storage
      .from(bucket)
      .upload(input.path, assembled.zip, {
        upsert: true,
        contentType: "application/zip",
      });
    if (uploadError) {
      await discard();
      return { ok: false, error: dbError(t, uploadError.message) };
    }
    const { error } = await s.supabase.from("artifact_versions").insert({
      artifact_id: input.artifactId,
      version,
      file_path: input.path,
      file_size: assembled.zip.byteLength,
      sha256: assembled.sha256,
      manifest_json: assembled.manifest,
      prompt_md: assembled.docs.prompt || null,
      tests_md: assembled.docs.tests || null,
      changelog_md: changelogMd,
      instructions_md: instructionsMd,
    });
    if (error) {
      await discard();
      return {
        ok: false,
        error: /mayor que/.test(error.message)
          ? t("versionNotHigher", { version })
          : dbError(t, error.message),
      };
    }
  } else if (input.purpose === "demo" || input.purpose === "cover") {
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
  refreshCatalogIf(wasPublic && input.purpose !== "package");
  return { ok: true, findings };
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
