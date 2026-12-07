"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { isUuid } from "@/lib/creator/paths";
import {
  notifyArtifactReviewed,
  notifyVersionReviewed,
} from "@/lib/email/notify";
import { percentToBps } from "@/lib/fees";
import { rejectionSchema } from "@/lib/creator/schemas";
import { EVENTS } from "@/lib/observability/events";
import { trackServer } from "@/lib/observability/server-events";
import { createClient } from "@/lib/supabase/server";

/*
 * Acciones de administración. Cada una llama a una función de la base de datos
 * que comprueba que quien la usa es admin y deja constancia en la auditoría.
 */

export type ActionResult =
  { ok: true; message?: string } | { ok: false; error: string };

async function db() {
  const supabase = await createClient();
  if (!supabase) redirect("/login?error=config");
  return supabase;
}

function fail(message: string | undefined): ActionResult {
  if (message && /admin/i.test(message))
    return { ok: false, error: "Solo un admin puede hacer esto." };
  // Los mensajes de las funciones de revisión ya están en español y son para el admin.
  return {
    ok: false,
    error: message || "No se ha podido guardar. Inténtalo de nuevo.",
  };
}

function parseReview(formData: FormData) {
  const target = String(formData.get("target") ?? "");
  const decision = formData.get("decision");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!isUuid(target) || (decision !== "approve" && decision !== "reject"))
    return null;
  return { target, approve: decision === "approve", reason };
}

/** Aprobar o rechazar un artefacto pendiente (y su versión pendiente). */
export async function reviewArtifact(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const input = parseReview(formData);
  if (!input) return { ok: false, error: "Datos no válidos." };
  if (!input.approve) {
    const parsed = rejectionSchema.safeParse(input.reason);
    if (!parsed.success)
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Motivo no válido.",
      };
  }
  const supabase = await db();
  const { data, error } = await supabase.rpc("admin_review_artifact", {
    target: input.target,
    approve: input.approve,
    reason: input.approve ? undefined : input.reason,
  });
  if (error) return fail(error.message);
  updateTag(CATALOG_TAG);
  // El correo al creador sale después de responder: no retrasa al admin.
  after(() => notifyArtifactReviewed(data));
  if (input.approve)
    after(() =>
      trackServer(EVENTS.artifactPublished, {
        artifact: data.slug,
        price_cents: data.price_cents,
      }),
    );
  redirect(`/admin?revisado=${input.approve ? "aprobado" : "rechazado"}`);
}

/** Aprobar o rechazar una versión nueva de un artefacto ya publicado. */
export async function reviewVersion(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const input = parseReview(formData);
  if (!input) return { ok: false, error: "Datos no válidos." };
  if (!input.approve) {
    const parsed = rejectionSchema.safeParse(input.reason);
    if (!parsed.success)
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Motivo no válido.",
      };
  }
  const supabase = await db();
  const { data, error } = await supabase.rpc("admin_review_version", {
    target: input.target,
    approve: input.approve,
    reason: input.approve ? undefined : input.reason,
  });
  if (error) return fail(error.message);
  updateTag(CATALOG_TAG);
  // Correo al creador y, si se aprueba, aviso a quienes lo pidieron.
  after(() => notifyVersionReviewed(data));
  redirect(
    `/admin?revisado=${input.approve ? "version-aprobada" : "version-rechazada"}`,
  );
}

export async function setFeatured(formData: FormData): Promise<void> {
  const target = String(formData.get("target") ?? "");
  const value = formData.get("value") === "true";
  if (!isUuid(target)) return;
  const supabase = await db();
  const { error } = await supabase.rpc("admin_set_featured", { target, value });
  if (!error) updateTag(CATALOG_TAG);
  redirect(`/admin/destacados${error ? "?error=1" : ""}`);
}

export async function updateUser(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const target = String(formData.get("target") ?? "");
  if (!isUuid(target)) return { ok: false, error: "Usuario no válido." };
  const fee = percentToBps(String(formData.get("fee") ?? ""));
  if (fee === "invalid")
    return { ok: false, error: "La comisión es un porcentaje entre 0 y 100." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_update_user", {
    target,
    // La función acepta null (sin comisión propia), aunque el tipo generado no lo refleje.
    fee_bps: fee as number,
    blocked: formData.get("blocked") === "on",
  });
  if (error) return fail(error.message);
  return { ok: true, message: "Guardado." };
}

export async function updateSettings(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const def = percentToBps(String(formData.get("defaultFee") ?? ""));
  const founding = percentToBps(String(formData.get("foundingFee") ?? ""));
  if (
    def === null ||
    def === "invalid" ||
    founding === null ||
    founding === "invalid"
  ) {
    return {
      ok: false,
      error: "Las comisiones son porcentajes entre 0 y 100.",
    };
  }
  const supabase = await db();
  const { error } = await supabase.rpc("admin_update_settings", {
    default_fee: def,
    founding_fee: founding,
  });
  if (error) return fail(error.message);
  updateTag(CATALOG_TAG);
  return {
    ok: true,
    message: "Comisiones guardadas. Se aplican a las ventas nuevas.",
  };
}

export async function resolveReport(formData: FormData): Promise<void> {
  const target = String(formData.get("target") ?? "");
  const status = String(formData.get("status") ?? "");
  if (
    !isUuid(target) ||
    !["open", "reviewing", "resolved", "dismissed"].includes(status)
  )
    return;
  const supabase = await db();
  const { error } = await supabase.rpc("admin_resolve_report", {
    target,
    new_status: status as "open" | "reviewing" | "resolved" | "dismissed",
  });
  redirect(`/admin/reportes${error ? "?error=1" : ""}`);
}
