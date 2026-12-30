"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { isUuid } from "@/lib/creator/paths";
import {
  notifyAffectedBuyers,
  notifyAppeal,
  notifyArtifactReviewed,
  notifyReport,
  notifyTicket,
  notifyRoleChange,
  notifyVersionReviewed,
} from "@/lib/email/notify";
import { parseEmails } from "@/lib/admin/pilot";
import { decisionSchema, liftSchema } from "@/lib/moderation/reports";
import { percentToBps } from "@/lib/fees";
import {
  parseEuros,
  refundDecisionSchema,
  remedyMovesMoney,
} from "@/lib/purchase/refunds";
import { rejectionSchema } from "@/lib/creator/schemas";
import { EVENTS } from "@/lib/observability/events";
import { trackServer } from "@/lib/observability/server-events";
import { sentryDsn } from "@/lib/observability/config";
import { reportError } from "@/lib/observability/report";
import { getStripe } from "@/lib/stripe/client";
import { runReconciliation } from "@/lib/stripe/reconcile";
import { reconcileDeps } from "@/lib/stripe/reconcile-deps";
import {
  finishRefunds,
  refundStore,
  sendRefund,
  toOperation,
} from "@/lib/stripe/refund-deps";
import { runRefund, type RefundOutcome } from "@/lib/stripe/refund";
import { saveDisputeEvidence } from "@/lib/stripe/dispute";
import { isDisputeId } from "@/lib/stripe/dispute-evidence";
import { siteConfig } from "@/config/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/supabase/session";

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

/** Quién hace el cambio (para los avisos de permisos). */
async function actorId(
  supabase: Awaited<ReturnType<typeof db>>,
): Promise<string | null> {
  const { data } = await supabase.auth.getClaims();
  return typeof data?.claims?.sub === "string" ? data.claims.sub : null;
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

const MOVES = ["quarantined", "withdrawn", "pending", "rejected"] as const;
type Move = (typeof MOVES)[number];

/**
 * Cuarentena, liberación, rechazo tras cuarentena y retirada de una versión
 * (MOD-02, MOD-04, PKG-04). Retirar la versión actual vuelve a la anterior.
 */
export async function moveVersion(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const target = String(formData.get("target") ?? "");
  const to = String(formData.get("to") ?? "") as Move;
  if (!isUuid(target) || !MOVES.includes(to))
    return { ok: false, error: "Datos no válidos." };
  const parsed = rejectionSchema.safeParse(
    String(formData.get("reason") ?? "").trim(),
  );
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Motivo no válido.",
    };
  const supabase = await db();
  const { data, error } = await supabase.rpc("admin_move_version", {
    target,
    to_status: to,
    reason: parsed.data,
  });
  if (error) return fail(error.message);
  updateTag(CATALOG_TAG);
  redirect(`/admin/revision/${data.artifact_id}?version=${to}`);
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

/** IAM-06: suspender (con motivo) o reactivar una cuenta. */
export async function setSuspension(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const target = String(formData.get("target") ?? "");
  if (!isUuid(target)) return { ok: false, error: "Usuario no válido." };
  const suspended = formData.get("suspended") === "on";
  const reason = String(formData.get("reason") ?? "").trim();
  if (suspended && reason.length < 10)
    return {
      ok: false,
      error: "Explica el motivo de la suspensión (al menos 10 caracteres).",
    };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_set_suspension", {
    target,
    suspended,
    reason: suspended ? reason : undefined,
  });
  if (error) return fail(error.message);
  updateTag(CATALOG_TAG);
  refresh();
  return {
    ok: true,
    message: suspended ? "Cuenta suspendida." : "Cuenta reactivada.",
  };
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

/** Crear (sin `target`) o modificar una categoría. */
export async function saveCategory(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const rawTarget = String(formData.get("target") ?? "");
  const target = rawTarget === "" ? null : Number(rawTarget);
  const order = Number(String(formData.get("sortOrder") ?? "0") || "0");
  if (
    (target !== null && !Number.isInteger(target)) ||
    !Number.isInteger(order) ||
    order < 0 ||
    order > 999
  )
    return { ok: false, error: "Datos no válidos." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_save_category", {
    // La función acepta null (categoría nueva), aunque el tipo generado no lo refleje.
    target: target as number,
    new_slug: String(formData.get("slug") ?? "").trim(),
    new_name_es: String(formData.get("nameEs") ?? ""),
    new_name_en: String(formData.get("nameEn") ?? ""),
    // «Chispa (por defecto)» llega vacío: la función espera null para «sin icono».
    new_icon: (String(formData.get("icon") ?? "").trim() || null) as string,
    new_sort_order: order,
  });
  if (error) return fail(error.message);
  updateTag(CATALOG_TAG);
  if (target === null) redirect("/admin/categorias?creada=1");
  return { ok: true, message: "Guardado." };
}

export async function deleteCategory(formData: FormData): Promise<void> {
  const target = Number(formData.get("target"));
  if (!Number.isInteger(target)) return;
  const supabase = await db();
  const { error } = await supabase.rpc("admin_delete_category", { target });
  if (error) redirect("/admin/categorias?error=con-artefactos");
  updateTag(CATALOG_TAG);
  redirect("/admin/categorias?borrada=1");
}

/**
 * Reembolso total de un pedido pagado: la base de datos lo valida y lo anota,
 * y Stripe devuelve el dinero. El pedido pasa a «Reembolsado» (y se retira el
 * acceso) cuando llega la confirmación de Stripe al webhook.
 */
export async function refundOrder(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const target = String(formData.get("target") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!isUuid(target)) return { ok: false, error: "Pedido no válido." };
  const stripe = getStripe();
  if (!stripe)
    return {
      ok: false,
      error: "Los pagos están apagados: no hay nada que reembolsar en Stripe.",
    };
  const service = createAdminClient();
  if (!service) return { ok: false, error: "Falta la clave de servidor." };
  const supabase = await db();
  const { data, error } = await supabase.rpc("admin_refund_order", {
    target,
    reason,
  });
  if (error) return fail(error.message);
  const order = data[0];
  if (!order) return { ok: false, error: "Pedido no encontrado." };
  let outcome: RefundOutcome;
  try {
    outcome = await sendRefund(service, stripe, {
      orderId: target,
      requestId: null,
      paymentIntentId: order.payment_intent,
      amountCents: order.amount_cents,
      creatorShareCents: null,
      reason,
    });
  } catch (err) {
    outcome = { state: "unknown", error: err };
  }
  return refundMessage(
    outcome,
    target,
    "Reembolso enviado a Stripe. El pedido pasará a «Reembolsado» en cuanto Stripe lo confirme.",
  );
}

/** Lo que ve finanzas según cómo haya acabado la devolución (B-03). */
async function refundMessage(
  outcome: RefundOutcome,
  orderId: string,
  success: string,
): Promise<ActionResult> {
  if ("error" in outcome)
    await reportError(outcome.error, "stripe-refund", { order_id: orderId });
  switch (outcome.state) {
    case "done":
      return { ok: true, message: success };
    case "recovering":
      return {
        ok: true,
        message:
          "El comprador ya tiene su devolución: no la repitas. Falta recuperar la parte del creador; se reintenta cada día y también desde Contabilidad.",
      };
    case "rejected":
      return {
        ok: false,
        error:
          "Stripe ha rechazado la devolución y no se ha movido dinero. Puedes volver a decidirla (ver el runbook de reembolso manual).",
      };
    default:
      return {
        ok: false,
        error:
          "No sabemos si Stripe ha recibido la devolución. No la hagas a mano: reinténtala desde Contabilidad, que no la paga dos veces.",
      };
  }
}

/** Reintenta una devolución a medias (Contabilidad). Nunca la paga dos veces. */
export async function retryRefund(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const target = String(formData.get("target") ?? "");
  if (!isUuid(target)) return { ok: false, error: "Devolución no válida." };
  const stripe = getStripe();
  const service = createAdminClient();
  if (!stripe || !service)
    return { ok: false, error: "Los pagos están apagados." };
  const supabase = await db();
  const { data, error } = await supabase.rpc("admin_refund_operation_retry", {
    target,
  });
  if (error) return fail(error.message);
  const op = data[0];
  if (!op) return { ok: true, message: "Esta devolución ya está terminada." };
  const outcome = await runRefund(
    stripe,
    refundStore(service),
    toOperation(op),
    { reason: "reintento", send: true },
  );
  const result = await refundMessage(
    outcome,
    op.order_id,
    "Devolución terminada.",
  );
  if (outcome.state !== "unknown") refresh();
  return result;
}

/**
 * Decisión sobre una denuncia (MOD-05): en revisión, resuelta o descartada,
 * con motivo (se envía a quien denunció y, si se actúa, al creador) y
 * suspensión cautelar opcional del producto.
 */
export async function decideReport(formData: FormData): Promise<void> {
  const parsed = decisionSchema.safeParse({
    reportId: String(formData.get("target") ?? ""),
    status: String(formData.get("status") ?? ""),
    note: String(formData.get("note") ?? ""),
    suspend: formData.get("suspend") === "on",
  });
  if (!parsed.success) {
    const path = parsed.error.issues[0]?.path[0];
    redirect(
      `/admin/reportes?error=${path === "note" ? "nota" : path === "suspend" ? "suspender" : "1"}`,
    );
  }
  const d = parsed.data;
  const supabase = await db();
  const { error } = await supabase.rpc("admin_decide_report", {
    target: d.reportId,
    new_status: d.status,
    note: d.note || null,
    suspend: d.suspend,
  });
  if (error)
    redirect(
      `/admin/reportes?error=${error.code === "42501" ? "permiso" : "1"}`,
    );
  if (d.suspend) updateTag(CATALOG_TAG);
  if (d.status !== "reviewing")
    after(() => notifyReport(d.reportId, "decided"));
  // Quien ya lo tiene recibe un aviso (MOD-05); uno por denuncia.
  if (d.suspend) after(() => notifyAffectedBuyers(d.reportId));
  redirect(`/admin/reportes?ok=${d.suspend ? "suspendido" : "1"}`);
}

/** Levanta la suspensión de un producto: vuelve al catálogo (MOD-05). */
export async function liftSuspension(formData: FormData): Promise<void> {
  const parsed = liftSchema.safeParse({
    artifactId: String(formData.get("artifact") ?? ""),
    reason: String(formData.get("reason") ?? ""),
  });
  if (!parsed.success) redirect("/admin/reportes?ver=todos&error=nota");
  const supabase = await db();
  const { error } = await supabase.rpc("admin_lift_suspension", {
    target: parsed.data.artifactId,
    reason: parsed.data.reason,
  });
  if (error) redirect("/admin/reportes?ver=todos&error=1");
  updateTag(CATALOG_TAG);
  redirect("/admin/reportes?ver=todos&ok=levantada");
}

// ---------------------------------------------------------------------------
// Compatibilidad (POR-02, MOD-03)
// ---------------------------------------------------------------------------

/** Alta o edición de una combinación cliente × plan × modo de importación. */
export async function saveCompatTarget(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const raw = String(formData.get("target") ?? "");
  const target = raw === "" ? null : Number(raw);
  const order = Number(String(formData.get("sortOrder") ?? "0") || "0");
  const client = String(formData.get("client") ?? "").trim();
  const plan = String(formData.get("plan") ?? "").trim();
  if (
    (target !== null && !Number.isInteger(target)) ||
    !Number.isInteger(order) ||
    order < 0 ||
    order > 999 ||
    client.length < 2 ||
    plan.length < 2
  )
    return { ok: false, error: "Rellena cliente y plan (2 caracteres o más)." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_save_compat_target", {
    target,
    client,
    plan,
    import_mode: String(formData.get("importMode") ?? "").trim(),
    active: formData.get("active") === "on",
    sort_order: order,
  });
  if (error)
    return fail(
      /duplicate|unique/i.test(error.message)
        ? "Esa combinación ya existe."
        : error.message,
    );
  updateTag(CATALOG_TAG);
  if (target === null) redirect("/admin/compatibilidad?creada=1");
  return { ok: true, message: "Guardado." };
}

export async function updateCompatSettings(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const days = Number(formData.get("maxAgeDays"));
  if (!Number.isInteger(days) || days < 1 || days > 365)
    return { ok: false, error: "Indica entre 1 y 365 días." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_update_compat_settings", {
    max_age_days: days,
    required_for_sale: formData.get("requiredForSale") === "on",
  });
  if (error) return fail(error.message);
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Guardado." };
}

/** Ventana de actualizaciones incluidas en la licencia (LIB-04, D04). */
export async function updateLibrarySettings(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const raw = String(formData.get("windowDays") ?? "").trim();
  const days = raw === "" ? null : Number(raw);
  if (days !== null && (!Number.isInteger(days) || days < 0 || days > 3650))
    return { ok: false, error: "Indica entre 0 y 3650 días, o déjalo vacío." };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_update_library_settings", {
    window_days: days,
  });
  if (error) return fail(error.message);
  return { ok: true, message: "Guardado." };
}

/** Registra el resultado de probar una versión en una combinación. */
export async function recordCompatTest(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const target = String(formData.get("target") ?? "");
  const combo = Number(formData.get("combo"));
  const result = formData.get("result");
  const minutesRaw = String(formData.get("minutes") ?? "").trim();
  const minutes = minutesRaw === "" ? undefined : Number(minutesRaw);
  const evidence = String(formData.get("evidenceUrl") ?? "").trim();
  if (
    !isUuid(target) ||
    !Number.isInteger(combo) ||
    (result !== "tested" && result !== "failed") ||
    (minutes !== undefined &&
      (!Number.isInteger(minutes) || minutes < 0 || minutes > 600))
  )
    return { ok: false, error: "Datos no válidos." };
  if (evidence && !evidence.startsWith("https://"))
    return {
      ok: false,
      error: "La evidencia tiene que ser un enlace https://.",
    };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_record_compat_test", {
    target,
    target_combo: combo,
    result,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
    evidence_url: evidence || undefined,
    minutes,
  });
  if (error) return fail(error.message);
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Prueba registrada." };
}

const STAFF_ROLES = ["moderator", "support", "finance"] as const;
type StaffRoleValue = (typeof STAFF_ROLES)[number];
function staffRole(value: FormDataEntryValue | null): StaffRoleValue | null {
  return STAFF_ROLES.find((r) => r === value) ?? null;
}

/** Concede un rol interno a una cuenta (PRO-05). Nunca a uno mismo. */
export async function grantStaff(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const target = String(formData.get("target") ?? "").trim();
  const role = staffRole(formData.get("role"));
  const until = String(formData.get("expires") ?? "").trim();
  if (!target || !role)
    return { ok: false, error: "Indica la cuenta y el rol." };
  const expires = until ? new Date(`${until}T23:59:59Z`) : null;
  if (expires && Number.isNaN(expires.getTime()))
    return { ok: false, error: "La fecha de caducidad no es válida." };
  const supabase = await db();
  const { data: who, error } = await supabase.rpc("admin_grant_staff", {
    target,
    wanted: role,
    expires: expires?.toISOString() ?? null,
  });
  if (error) return fail(error.message);
  const actor = await actorId(supabase);
  if (who && actor)
    after(() =>
      notifyRoleChange({
        kind: "granted",
        role,
        actorId: actor,
        targetId: who,
        expiresAt: expires?.toISOString() ?? null,
      }),
    );
  refresh();
  return { ok: true, message: "Rol concedido." };
}

export async function revokeStaff(formData: FormData): Promise<void> {
  const target = String(formData.get("target") ?? "");
  const role = staffRole(formData.get("role"));
  if (!isUuid(target) || !role) return;
  const supabase = await db();
  const { error } = await supabase.rpc("admin_revoke_staff", {
    target,
    wanted: role,
  });
  if (error) throw new Error(error.message);
  const actor = await actorId(supabase);
  if (actor)
    after(() =>
      notifyRoleChange({
        kind: "revoked",
        role,
        actorId: actor,
        targetId: target,
        expiresAt: null,
      }),
    );
  refresh();
}

/** Exige (o no) la verificación en dos pasos al equipo interno (IAM-04). */
export async function setStaffMfa(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const required = formData.get("required") === "on";
  const supabase = await db();
  const { error } = await supabase.rpc("admin_set_staff_mfa", { required });
  if (error) return fail(error.message);
  const actor = await actorId(supabase);
  if (actor)
    after(() => notifyRoleChange({ kind: "mfa", required, actorId: actor }));
  refresh();
  return {
    ok: true,
    message: required
      ? "Exigida: el equipo necesita la verificación en dos pasos."
      : "Ya no se exige.",
  };
}

/**
 * Envía a Sentry un error de prueba (área `alert-test`) para comprobar que las
 * alertas llegan (R4). Solo admin; no toca datos.
 */
export async function sendTestAlert(): Promise<ActionResult> {
  await requireStaff("/admin/ajustes", "admin");
  if (!sentryDsn())
    return fail(
      "Sentry no está activo: falta NEXT_PUBLIC_SENTRY_DSN en Vercel.",
    );
  const stamp = new Date().toISOString();
  const sent = await reportError(
    new Error(`Prueba de alerta de Glivik (${stamp})`),
    "alert-test",
  );
  return sent
    ? {
        ok: true,
        message:
          "Enviado a Sentry. Si la alerta está bien configurada, te llega un correo en unos minutos.",
      }
    : fail("No se ha podido enviar a Sentry. Revisa el DSN y vuelve a probar.");
}

/** Propone un ajuste manual del saldo de un creador (PAY-04): lo aprueba otra persona. */
export async function requestAdjustment(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const username = String(formData.get("username") ?? "")
    .trim()
    .replace(/^@/, "");
  const euros = Number(String(formData.get("amount") ?? "").replace(",", "."));
  const reason = String(formData.get("reason") ?? "").trim();
  const cents = Math.round(euros * 100);
  if (!username || !Number.isFinite(euros) || cents === 0) {
    return {
      ok: false,
      error: "Indica el creador y un importe distinto de 0.",
    };
  }
  if (reason.length < 10) {
    return { ok: false, error: "Explica el motivo (al menos 10 caracteres)." };
  }
  const supabase = await db();
  const { data: creator } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (!creator) return { ok: false, error: "No existe ese usuario." };
  const { error } = await supabase.rpc("admin_request_adjustment", {
    creator: creator.id,
    amount: cents,
    reason,
  });
  if (error) return fail(error.message);
  refresh();
  return {
    ok: true,
    message: "Ajuste propuesto. Ahora lo tiene que aprobar otra persona.",
  };
}

/** Aprueba o rechaza un ajuste propuesto por otra persona (doble aprobación). */
export async function decideAdjustment(formData: FormData): Promise<void> {
  const target = String(formData.get("target") ?? "");
  const approve = formData.get("decision") === "approve";
  if (!isUuid(target)) redirect("/admin/contabilidad");
  const supabase = await db();
  const { error } = await supabase.rpc("admin_decide_adjustment", {
    target,
    approve,
  });
  redirect(
    `/admin/contabilidad?${error ? "error=ajuste" : approve ? "aprobado=1" : "rechazado=1"}`,
  );
}

/** Quedarse una incidencia de conciliación para revisarla (PAY-05). */
export async function assignReconciliation(formData: FormData): Promise<void> {
  const target = String(formData.get("target") ?? "");
  if (!isUuid(target)) redirect("/admin/contabilidad");
  const supabase = await db();
  const { error } = await supabase.rpc("admin_assign_reconciliation", {
    target,
  });
  redirect(
    `/admin/contabilidad?${error ? "error=conciliacion" : "asignada=1"}#conciliacion`,
  );
}

/**
 * Cerrar una incidencia con evidencia (PAY-05). No cambia saldos: si hay que
 * corregir dinero, se propone un ajuste aparte.
 */
export async function closeReconciliation(formData: FormData): Promise<void> {
  const target = String(formData.get("target") ?? "");
  const evidence = String(formData.get("evidence") ?? "").trim();
  if (!isUuid(target)) redirect("/admin/contabilidad");
  if (evidence.length < 10)
    redirect("/admin/contabilidad?error=evidencia#conciliacion");
  const supabase = await db();
  const { error } = await supabase.rpc("admin_close_reconciliation", {
    target,
    evidence: evidence.slice(0, 1000),
  });
  redirect(
    `/admin/contabilidad?${error ? "error=conciliacion" : "cerrada=1"}#conciliacion`,
  );
}

/**
 * Decidir una solicitud de devolución (SUP-05). Soporte puede corregir o
 * rechazar con motivo; las vías con dinero (rebaja, resolución, desistimiento)
 * son de finanzas. La base de datos limita el importe a lo que queda por
 * devolver; aquí se envía a Stripe con una clave propia de la solicitud y se
 * recupera del creador solo su parte.
 */
export async function decideRefund(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = refundDecisionSchema.safeParse({
    target: formData.get("target"),
    remedy: formData.get("remedy"),
    amount: String(formData.get("amount") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos no válidos.",
    };
  const d = parsed.data;
  const ticket = String(formData.get("ticket") ?? "");
  const moves = remedyMovesMoney(d.remedy);
  const stripe = moves ? getStripe() : null;
  const service = moves ? createAdminClient() : null;
  if (moves && (!stripe || !service))
    return {
      ok: false,
      error: "Los pagos están apagados: no se puede devolver dinero ahora.",
    };

  const supabase = await db();
  const { data, error } = await supabase.rpc("admin_decide_refund", {
    target: d.target,
    choice: d.remedy,
    amount:
      d.remedy === "price_reduction"
        ? (parseEuros(d.amount ?? "") ?? undefined)
        : undefined,
    note: d.note || undefined,
  });
  if (error)
    return error.code === "42501"
      ? { ok: false, error: "Solo finanzas puede devolver dinero." }
      : fail(error.message);
  const stamp = String(Date.now());
  const decided = data[0];

  let result: ActionResult = {
    ok: true,
    message:
      "Decisión guardada. Quien la pidió ya tiene la respuesta en su caso.",
  };
  if (stripe && service && decided) {
    let outcome: RefundOutcome;
    try {
      outcome = await sendRefund(service, stripe, {
        orderId: decided.order_id,
        requestId: d.target,
        paymentIntentId: decided.payment_intent,
        amountCents: decided.refund_cents,
        creatorShareCents: decided.creator_share_cents,
        reason: d.note || d.remedy,
      });
    } catch (err) {
      outcome = { state: "unknown", error: err };
    }
    result = await refundMessage(
      outcome,
      decided.order_id,
      "Devolución enviada a Stripe. Quien la pidió ya tiene la respuesta en su caso.",
    );
    if (!result.ok) return result;
  }

  if (isUuid(ticket)) after(() => notifyTicket(ticket, "reply", stamp));
  refresh();
  return result;
}

/**
 * Decidir un recurso (MOD-05). La base de datos exige que lo decida otra
 * persona distinta de la que tomó la decisión recurrida.
 */
export async function decideAppeal(formData: FormData): Promise<void> {
  const target = String(formData.get("target") ?? "");
  const overturn = formData.get("overturn") === "1";
  const note = String(formData.get("note") ?? "").trim();
  if (!isUuid(target) || note.length < 10)
    redirect("/admin/reportes?error=nota");
  const supabase = await db();
  const { error } = await supabase.rpc("admin_decide_appeal", {
    target,
    overturn,
    note,
  });
  if (error)
    redirect(
      `/admin/reportes?error=${error.code === "42501" ? "recurso-permiso" : "1"}`,
    );
  if (overturn) updateTag(CATALOG_TAG);
  after(() => notifyAppeal(target, "decided"));
  redirect("/admin/reportes?ok=recurso");
}

/**
 * Cerrar un mes del libro contable (PAY-03). La base de datos comprueba que es
 * el siguiente mes terminado y que no quedan ajustes ni incidencias de él.
 */
export async function closeLedgerPeriod(formData: FormData): Promise<void> {
  const target = String(formData.get("period") ?? "");
  if (!/^\d{4}-\d{2}-01$/.test(target)) redirect("/admin/contabilidad");
  if (formData.get("confirm") !== "on")
    redirect("/admin/contabilidad?error=confirmar-cierre#periodos");
  const supabase = await db();
  const { error } = await supabase.rpc("admin_close_ledger_period", { target });
  redirect(
    `/admin/contabilidad?${error ? "error=cierre" : "periodo=1"}#periodos`,
  );
}

/**
 * Enviar al banco las pruebas de una disputa (SUP-05) tras revisarlas. Es
 * definitivo: Stripe solo admite un envío. La base de datos comprueba antes
 * que quien envía es de finanzas y que la disputa sigue pendiente.
 */
export async function submitDisputeEvidence(formData: FormData): Promise<void> {
  const dispute = String(formData.get("dispute") ?? "");
  if (!isDisputeId(dispute)) redirect("/admin/disputas");
  if (formData.get("reviewed") !== "on")
    redirect("/admin/disputas?error=revisar");
  const stripe = getStripe();
  if (!stripe) redirect("/admin/disputas?error=pagos");
  const supabase = await db();
  const { data, error } = await supabase.rpc("admin_dispute_to_submit", {
    dispute,
  });
  if (error) redirect("/admin/disputas?error=estado");
  try {
    await saveDisputeEvidence(stripe, data, siteConfig.url, true);
  } catch (err) {
    await reportError(err, "stripe-dispute-evidence", { dispute });
    redirect("/admin/disputas?error=stripe");
  }
  const marked = await supabase.rpc("admin_dispute_submitted", { dispute });
  if (marked.error) {
    // Stripe ya lo tiene: solo falta la anotación. Se avisa para revisarlo.
    await reportError(marked.error, "stripe-dispute-evidence", { dispute });
    redirect("/admin/disputas?error=anotar");
  }
  redirect("/admin/disputas?enviada=1");
}

/* ---------- Ventas y piloto (GTM-05, TST-05) ---------- */

/** Detener o reanudar las ventas nuevas, sin volver a desplegar. */
export async function setSalesPaused(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const paused = formData.get("paused") === "true";
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 10 || reason.length > 500)
    return {
      ok: false,
      error: "Explica el motivo (entre 10 y 500 caracteres).",
    };
  const supabase = await db();
  const { error } = await supabase.rpc("admin_set_sales_paused", {
    paused,
    reason,
  });
  if (error) return fail(error.message);
  refresh();
  return {
    ok: true,
    message: paused ? "Ventas detenidas." : "Ventas reanudadas.",
  };
}

/** Abrir Glivik a todos o solo a las personas invitadas. */
export async function setPilotOnly(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const enabled = formData.get("enabled") === "true";
  const supabase = await db();
  const { error } = await supabase.rpc("admin_set_pilot_only", { enabled });
  if (error) return fail(error.message);
  refresh();
  return {
    ok: true,
    message: enabled
      ? "Piloto cerrado: solo personas invitadas."
      : "Abierto a todos.",
  };
}

export async function invitePilot(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseEmails(String(formData.get("emails") ?? ""));
  if (!parsed.ok) return parsed;
  const supabase = await db();
  const { error } = await supabase.rpc("admin_invite_pilot", {
    emails: parsed.emails,
    creators: formData.get("creators") === "on",
  });
  if (error) return fail(error.message);
  refresh();
  return {
    ok: true,
    message:
      parsed.emails.length === 1
        ? "Persona invitada. Avísale tú: Glivik no le envía ningún correo."
        : `${parsed.emails.length} personas invitadas. Avísales tú: Glivik no les envía ningún correo.`,
  };
}

export async function removePilotInvite(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await db();
  const { error } = await supabase.rpc("admin_remove_pilot_invite", {
    target: String(formData.get("target") ?? ""),
  });
  if (error) return fail(error.message);
  refresh();
  return { ok: true, message: "Invitación retirada." };
}

/* ---------- Conciliación a mano (PAY-05) ---------- */

/**
 * La misma conciliación de cada día, cuando finanzas la pide. Lee de Stripe y
 * recupera pagos atascados; repetirla es seguro.
 */
export async function reconcileNow(): Promise<ActionResult> {
  await requireStaff("/admin/contabilidad", "finance");
  const stripe = getStripe();
  const service = createAdminClient();
  if (!stripe || !service)
    return {
      ok: false,
      error: "Los pagos están apagados: no hay nada que conciliar.",
    };
  try {
    // Antes de comparar, se terminan las devoluciones que quedaron a medias.
    const refunds = await finishRefunds(service, stripe);
    const result = await runReconciliation(
      reconcileDeps(service, stripe),
      new Date(),
    );
    refresh();
    const summary = `${result.checked} pagos revisados, ${result.recovered} pedidos recuperados, ${result.open} incidencias abiertas y ${refunds.pending} devoluciones a medias.`;
    return result.failures.length > 0
      ? {
          ok: false,
          error: `Terminó con ${result.failures.length} fallos. ${summary}`,
        }
      : { ok: true, message: `Conciliación terminada: ${summary}` };
  } catch (error) {
    await reportError(error, "reconciliation");
    return {
      ok: false,
      error: "No se ha podido conciliar. Inténtalo de nuevo en unos minutos.",
    };
  }
}
