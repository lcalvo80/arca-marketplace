"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNextPath } from "@/lib/auth/access";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

/*
 * Verificación en dos pasos con una app de autenticación (IAM-04). Supabase
 * guarda el secreto; aquí solo se inicia el alta, se comprueba el código y se
 * da de baja. Glivik nunca ve ni guarda el secreto después del alta.
 */

export type MfaState = {
  ok: boolean;
  error?: string;
  message?: string;
  enrollment?: { factorId: string; qr: string; secret: string };
};

const codeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Escribe los 6 números que muestra la app.");

async function session() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return userId ? { supabase, userId } : null;
}

/** Empieza el alta: devuelve el QR y la clave para la app. */
export async function startEnrollment(): Promise<MfaState> {
  const s = await session();
  if (!s) return { ok: false, error: "Inicia sesión de nuevo." };
  if (!(await limitByUser(RATE_LIMITS.account, s.userId)))
    return { ok: false, error: "Demasiados intentos. Espera unos minutos." };
  // Un alta que no se terminó se descarta antes de empezar otra.
  const { data: factors } = await s.supabase.auth.mfa.listFactors();
  for (const f of factors?.all ?? [])
    if (f.factor_type === "totp" && f.status === "unverified")
      await s.supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await s.supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Glivik ${new Date().toISOString().slice(0, 10)}`,
  });
  if (error || !data)
    return {
      ok: false,
      error:
        "No se puede activar ahora mismo. Si sigue pasando, escríbenos desde la ayuda.",
    };
  return {
    ok: true,
    enrollment: {
      factorId: data.id,
      qr: data.totp.qr_code,
      secret: data.totp.secret,
    },
  };
}

/** Comprueba el código: termina el alta o verifica la sesión actual (aal2). */
export async function verifyCode(
  _prev: MfaState | null,
  formData: FormData,
): Promise<MfaState> {
  const s = await session();
  if (!s) return { ok: false, error: "Inicia sesión de nuevo." };
  if (!(await limitByUser(RATE_LIMITS.loginIp, s.userId)))
    return { ok: false, error: "Demasiados intentos. Espera unos minutos." };
  const code = codeSchema.safeParse(formData.get("code") ?? "");
  if (!code.success) return { ok: false, error: code.error.issues[0]?.message };
  const factorId = z.uuid().safeParse(formData.get("factorId"));
  if (!factorId.success) return { ok: false, error: "Vuelve a empezar." };
  const { error } = await s.supabase.auth.mfa.challengeAndVerify({
    factorId: factorId.data,
    code: code.data,
  });
  if (error)
    return {
      ok: false,
      error: "El código no es correcto o ha caducado. Prueba con el siguiente.",
    };
  const next = safeNextPath(formData.get("next"), "");
  if (next) redirect(next);
  refresh();
  return { ok: true, message: "Verificación en dos pasos activa." };
}

/** Desactiva la verificación (exige una sesión ya verificada). */
export async function removeFactor(formData: FormData): Promise<void> {
  const s = await session();
  if (!s) return;
  const factorId = z.uuid().safeParse(formData.get("factorId"));
  if (!factorId.success) return;
  await s.supabase.auth.mfa.unenroll({ factorId: factorId.data });
  refresh();
}
