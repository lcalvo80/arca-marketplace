"use server";

import { notifyReport } from "@/lib/email/notify";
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

const TOO_MANY = "Has enviado muchas denuncias seguidas. Espera un poco.";

/** Traduce los códigos de la base de datos a un mensaje para la persona. */
function dbError(error: { code?: string; message: string }): string {
  switch (error.code) {
    case "53400":
      return TOO_MANY;
    case "23505":
      return "Ya tienes una denuncia abierta sobre este producto. Te escribiremos con la decisión.";
    case "22023":
      return error.message;
    case "P0002":
      return "Este producto ya no está publicado.";
    default:
      return "No hemos podido registrar la denuncia. Inténtalo de nuevo.";
  }
}

export async function submitReport(
  _prev: ReportState | null,
  formData: FormData,
): Promise<ReportState> {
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
      error: parsed.error.issues[0]?.message ?? "Datos no válidos.",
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
      return { ok: false, error: TOO_MANY };
    const { data, error } = await supabase
      .rpc("submit_report", {
        artifact: d.artifactId,
        why: d.reason,
        msg: d.details,
        evidence: d.evidence ?? null,
      })
      .single();
    if (error) return { ok: false, error: dbError(error) };
    result = data;
  } else {
    if (!(await limitByIp(RATE_LIMITS.report)))
      return { ok: false, error: TOO_MANY };
    const email = contactEmailSchema.safeParse(field(formData, "email").trim());
    if (!email.success)
      return { ok: false, error: email.error.issues[0]?.message };
    const admin = createAdminClient();
    if (!admin)
      return {
        ok: false,
        error: "El formulario no está disponible ahora mismo.",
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
    if (error) return { ok: false, error: dbError(error) };
    result = data;
  }
  await notifyReport(result.id, "received");
  return { ok: true, number: Number(result.number) };
}
