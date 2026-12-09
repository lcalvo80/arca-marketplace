"use server";

import { refresh } from "next/cache";
import { redirect as nextRedirect } from "next/navigation";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { redirect } from "@/i18n/navigation";
import { CLOSE_CONFIRMATION, signedInRecently } from "@/lib/account/reauth";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type AccountState = { ok: boolean; message?: string; error?: string };

const SETTINGS = "/account/settings";

async function session() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { supabase, claims, userId: claims.sub };
}

const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(80, "El nombre tiene como máximo 80 caracteres."),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^([A-Z]{2})?$/, "El país son dos letras (ES, MX…)."),
  locale: z.enum(["es", "en"]),
});

/** Nombre visible, país e idioma (IAM-02). El rol y los cobros no se editan aquí. */
export async function saveProfile(
  _prev: AccountState | null,
  formData: FormData,
): Promise<AccountState> {
  const s = await session();
  if (!s) return { ok: false, error: "Inicia sesión de nuevo." };
  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    country: formData.get("country") ?? "",
    locale: formData.get("locale"),
  });
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos no válidos.",
    };
  const { displayName, country, locale } = parsed.data;
  const { data: before } = await s.supabase
    .from("profiles")
    .select("locale")
    .eq("id", s.userId)
    .single();
  const { error } = await s.supabase
    .from("profiles")
    .update({
      display_name: displayName || null,
      country: country || null,
      locale,
    })
    .eq("id", s.userId);
  if (error)
    return { ok: false, error: "No hemos podido guardar los cambios." };
  // Al cambiar de idioma, la página se abre en el nuevo.
  if (before && before.locale !== locale)
    redirect({ href: `${SETTINGS}?guardado=1`, locale });
  refresh();
  return { ok: true, message: "Guardado." };
}

/** Correos que recibe: resumen semanal, novedades de versiones y comerciales. */
export async function saveEmailPrefs(
  _prev: AccountState | null,
  formData: FormData,
): Promise<AccountState> {
  const s = await session();
  if (!s) return { ok: false, error: "Inicia sesión de nuevo." };
  const prefs = {
    product_updates: formData.get("productUpdates") === "on",
    marketing: formData.get("marketing") === "on",
    ...(formData.has("weeklySummaryShown")
      ? { weekly_summary: formData.get("weeklySummary") === "on" }
      : {}),
  };
  // Actualizar y, si aún no hay fila, crearla (no hay permiso para tocar user_id).
  const { data: updated, error: updateError } = await s.supabase
    .from("email_prefs")
    .update(prefs)
    .eq("user_id", s.userId)
    .select("user_id");
  const { error } =
    updateError || updated?.length
      ? { error: updateError }
      : await s.supabase
          .from("email_prefs")
          .insert({ user_id: s.userId, ...prefs });
  if (error)
    return { ok: false, error: "No hemos podido guardar los cambios." };
  refresh();
  return { ok: true, message: "Guardado." };
}

/**
 * Cambio de correo (IAM-02): pide haber iniciado sesión hace poco. Supabase
 * envía la confirmación al correo nuevo y el aviso al anterior; hasta que se
 * confirma, sigue valiendo el de siempre.
 */
export async function changeEmail(
  _prev: AccountState | null,
  formData: FormData,
): Promise<AccountState> {
  const s = await session();
  if (!s) return { ok: false, error: "Inicia sesión de nuevo." };
  if (!signedInRecently(s.claims))
    return {
      ok: false,
      error:
        "Por seguridad, vuelve a iniciar sesión antes de cambiar el correo.",
    };
  if (!(await limitByUser(RATE_LIMITS.account, s.userId)))
    return { ok: false, error: "Demasiados intentos. Prueba más tarde." };
  const email = z
    .email()
    .max(254)
    .safeParse(
      String(formData.get("email") ?? "")
        .trim()
        .toLowerCase(),
    );
  if (!email.success) return { ok: false, error: "Escribe un correo válido." };
  if (email.data === s.claims.email)
    return { ok: false, error: "Ese ya es tu correo." };
  const { error } = await s.supabase.auth.updateUser(
    { email: email.data },
    {
      emailRedirectTo: `${siteConfig.url}/auth/callback?next=${encodeURIComponent(SETTINGS)}`,
    },
  );
  if (error)
    return {
      ok: false,
      error: "No hemos podido iniciar el cambio. Revisa el correo.",
    };
  return {
    ok: true,
    message:
      "Te hemos enviado un enlace al correo nuevo. El cambio se hace al confirmarlo.",
  };
}

/**
 * Cierre de cuenta (IAM-06): confirmación escrita e inicio de sesión
 * reciente. La base de datos anonimiza el perfil y conserva lo que la ley
 * obliga a guardar; aquí se impide volver a entrar.
 */
export async function closeAccount(
  _prev: AccountState | null,
  formData: FormData,
): Promise<AccountState> {
  const s = await session();
  if (!s) return { ok: false, error: "Inicia sesión de nuevo." };
  const typed = String(formData.get("confirm") ?? "").trim();
  if (!Object.values(CLOSE_CONFIRMATION).includes(typed as "CERRAR"))
    return {
      ok: false,
      error: `Escribe ${CLOSE_CONFIRMATION.es} para confirmar.`,
    };
  if (!signedInRecently(s.claims))
    return {
      ok: false,
      error:
        "Por seguridad, vuelve a iniciar sesión antes de cerrar la cuenta.",
    };
  const { error } = await s.supabase.rpc("close_my_account");
  if (error)
    return {
      ok: false,
      error:
        error.code === "55000" || error.code === "22023"
          ? error.message
          : "No hemos podido cerrar la cuenta. Inténtalo de nuevo.",
    };
  // Sin clave de servidor no se puede bloquear el acceso en Auth; la cuenta
  // ya está cerrada en la base de datos y la sesión deja de valer.
  await createAdminClient()?.auth.admin.updateUserById(s.userId, {
    ban_duration: "876000h",
  });
  await s.supabase.auth.signOut();
  nextRedirect("/?cuenta=cerrada");
}

/** Cierra la sesión y vuelve al login para confirmar quién eres. */
export async function reauthenticate(): Promise<void> {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  nextRedirect(`/login?next=${encodeURIComponent(SETTINGS)}`);
}
