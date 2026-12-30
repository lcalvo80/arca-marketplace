"use server";

import { notifyReport } from "@/lib/email/notify";
import { actionTexts } from "@/lib/i18n/action-errors";
import { reportSchema } from "@/lib/moderation/reports";
import { limitByIp, limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { contactEmailSchema } from "@/lib/support/tickets";

/*
 * Denuncias desde la ficha (MOD-05). Con sesión va con la cuenta; sin sesión,
 * el servidor la registra con la clave secreta, con límite por IP y un correo
 * de contacto para el acuse y la decisión.
 */

export type ReportState = {
  ok: boolean;
  error?: string;
  number?: number;
};

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

type Texts = Awaited<ReturnType<typeof actionTexts>>;

/** Traduce los códigos de la base de datos a un mensaje para la persona. */
function dbError(
  { t, db }: Texts,
  error: { code?: string; message: string },
): string {
  switch (error.code) {
    case "53400":
      return t("tooManyReports");
    case "23505":
      return t("reportPending");
    case "22023":
      return db(error.message, t("reportFailed"));
    case "P0002":
      return t("productGone");
    default:
      return t("reportFailed");
  }
}

export async function submitReport(
  _prev: ReportState | null,
  formData: FormData,
): Promise<ReportState> {
  const texts = await actionTexts();
  const { t, issue } = texts;
  if (field(formData, "website")) return { ok: true, number: 0 }; // trampa para bots
  const parsed = reportSchema.safeParse({
    artifactId: field(formData, "artifactId"),
    reason: field(formData, "reason"),
    details: field(formData, "details"),
    evidence: field(formData, "evidence"),
  });
  if (!parsed.success)
    return {
      ok: false,
      error: issue(parsed.error),
    };
  const d = parsed.data;

  const supabase = await createClient();
  const { data: claims } = supabase
    ? await supabase.auth.getClaims()
    : { data: null };
  const userId = claims?.claims?.sub;

  let result: { id: string; number: number } | null = null;
  if (supabase && userId) {
    if (!(await limitByUser(RATE_LIMITS.report, userId)))
      return { ok: false, error: t("tooManyReports") };
    const { data, error } = await supabase
      .rpc("submit_report", {
        artifact: d.artifactId,
        why: d.reason,
        msg: d.details,
        evidence: d.evidence ?? null,
      })
      .single();
    if (error) return { ok: false, error: dbError(texts, error) };
    result = data;
  } else {
    if (!(await limitByIp(RATE_LIMITS.report)))
      return { ok: false, error: t("tooManyReports") };
    const email = contactEmailSchema.safeParse(field(formData, "email").trim());
    if (!email.success) return { ok: false, error: issue(email.error) };
    const admin = createAdminClient();
    if (!admin)
      return {
        ok: false,
        error: t("formUnavailable"),
      };
    const { data, error } = await admin
      .rpc("submit_public_report", {
        email: email.data,
        artifact: d.artifactId,
        why: d.reason,
        msg: d.details,
        evidence: d.evidence ?? null,
      })
      .single();
    if (error) return { ok: false, error: dbError(texts, error) };
    result = data;
  }
  await notifyReport(result.id, "received");
  return { ok: true, number: Number(result.number) };
}
