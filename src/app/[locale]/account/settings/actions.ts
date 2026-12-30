"use server";

import { refresh } from "next/cache";
import { redirect as nextRedirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { redirect } from "@/i18n/navigation";
import { CLOSE_CONFIRMATION, signedInRecently } from "@/lib/account/reauth";
import { actionTexts } from "@/lib/i18n/action-errors";
import { localePath } from "@/lib/i18n/redirect";
import { toLocale } from "@/lib/i18n/locale";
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
  displayName: z.string().trim().max(80, "maxChars:80"),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^([A-Z]{2})?$/, "countryFormat"),
  locale: z.enum(["es", "en"]),
});

/** Nombre visible, país e idioma (IAM-02). El rol y los cobros no se editan aquí. */
export async function saveProfile(
  _prev: AccountState | null,
  formData: FormData,
): Promise<AccountState> {
  const { t, issue } = await actionTexts();
  const s = await session();
  if (!s) return { ok: false, error: t("signIn") };
  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    country: formData.get("country") ?? "",
    locale: formData.get("locale"),
  });
  if (!parsed.success)
    return {
      ok: false,
      error: issue(parsed.error),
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
  if (error) return { ok: false, error: t("saveFailed") };
  // Al cambiar de idioma, la página se abre en el nuevo.
  if (before && before.locale !== locale)
    redirect({ href: `${SETTINGS}?guardado=1`, locale });
  refresh();
  return { ok: true, message: t("saved") };
}

/** Correos que recibe: resumen semanal, novedades de versiones y comerciales. */
export async function saveEmailPrefs(
  _prev: AccountState | null,
  formData: FormData,
): Promise<AccountState> {
  const { t } = await actionTexts();
  const s = await session();
  if (!s) return { ok: false, error: t("signIn") };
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
  if (error) return { ok: false, error: t("saveFailed") };
  refresh();
  return { ok: true, message: t("saved") };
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
  const { t } = await actionTexts();
  const s = await session();
  if (!s) return { ok: false, error: t("signIn") };
  if (!signedInRecently(s.claims))
    return {
      ok: false,
      error: t("reauthEmail"),
    };
  if (!(await limitByUser(RATE_LIMITS.account, s.userId)))
    return { ok: false, error: t("tooManyAttempts") };
  const email = z
    .email()
    .max(254)
    .safeParse(
      String(formData.get("email") ?? "")
        .trim()
        .toLowerCase(),
    );
  if (!email.success) return { ok: false, error: t("email") };
  if (email.data === s.claims.email)
    return { ok: false, error: t("sameEmail") };
  const { error } = await s.supabase.auth.updateUser(
    { email: email.data },
    {
      emailRedirectTo: `${siteConfig.url}/auth/callback?next=${encodeURIComponent(SETTINGS)}`,
    },
  );
  if (error)
    return {
      ok: false,
      error: t("emailChangeFailed"),
    };
  return {
    ok: true,
    message: t("emailChangeSent"),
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
  const { t, db } = await actionTexts();
  const s = await session();
  if (!s) return { ok: false, error: t("signIn") };
  const typed = String(formData.get("confirm") ?? "").trim();
  if (!Object.values(CLOSE_CONFIRMATION).includes(typed as "CERRAR"))
    return {
      ok: false,
      error: t("closeConfirm", {
        word: CLOSE_CONFIRMATION[toLocale(await getLocale())],
      }),
    };
  if (!signedInRecently(s.claims))
    return {
      ok: false,
      error: t("reauthClose"),
    };
  const { error } = await s.supabase.rpc("close_my_account");
  if (error)
    return {
      ok: false,
      error:
        error.code === "55000" || error.code === "22023"
          ? db(error.message, t("closeFailed"))
          : t("closeFailed"),
    };
  // Sin clave de servidor no se puede bloquear el acceso en Auth; la cuenta
  // ya está cerrada en la base de datos y la sesión deja de valer.
  await createAdminClient()?.auth.admin.updateUserById(s.userId, {
    ban_duration: "876000h",
  });
  await s.supabase.auth.signOut();
  nextRedirect((await localePath())("/?cuenta=cerrada"));
}

/** Cierra la sesión y vuelve al login para confirmar quién eres. */
export async function reauthenticate(): Promise<void> {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  nextRedirect(
    (await localePath())(`/login?next=${encodeURIComponent(SETTINGS)}`),
  );
}
