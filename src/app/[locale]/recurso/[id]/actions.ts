"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { notifyAppeal } from "@/lib/email/notify";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type AppealState = { ok: boolean; error?: string } | null;

const appealSchema = z.object({
  target: z.uuid(),
  message: z
    .string()
    .trim()
    .min(10, "Explica por qué no estás de acuerdo (al menos 10 caracteres).")
    .max(2000, "El texto es demasiado largo."),
});

/**
 * Recurrir una decisión de moderación (MOD-05). La base de datos comprueba
 * que es el creador (denuncia resuelta) o quien denunció (descartada), que no
 * han pasado seis meses y que no hay otro recurso suyo.
 */
export async function appealReport(
  _prev: AppealState,
  formData: FormData,
): Promise<AppealState> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Inicia sesión de nuevo." };
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { ok: false, error: "Inicia sesión de nuevo." };
  if (!(await limitByUser(RATE_LIMITS.report, userId)))
    return {
      ok: false,
      error: "Has enviado muchos avisos seguidos. Espera un poco.",
    };
  const parsed = appealSchema.safeParse({
    target: formData.get("target"),
    message: formData.get("message"),
  });
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos no válidos.",
    };
  const { data, error } = await supabase.rpc("appeal_report", {
    target: parsed.data.target,
    msg: parsed.data.message,
  });
  if (error)
    return {
      ok: false,
      error:
        error.code === "22023" || error.code === "23505"
          ? error.message
          : "No hemos podido enviar el recurso. Inténtalo de nuevo.",
    };
  after(() => notifyAppeal(data, "received"));
  refresh();
  return { ok: true };
}
