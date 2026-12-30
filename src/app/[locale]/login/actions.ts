"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { safeNextPath } from "@/lib/auth/access";
import { splitLocale, toLocale, withLocale } from "@/lib/i18n/locale";
import { localePath } from "@/lib/i18n/redirect";
import {
  emailSchema,
  providerSchema,
  type LoginFormState,
} from "@/lib/auth/schemas";
import { limitByIp } from "@/lib/security/limit";
import { rateLimit, RATE_LIMITS } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

// Origen de la petición (sirve en local, en previews y en producción).
async function requestOrigin(): Promise<string> {
  const origin = (await headers()).get("origin");
  return origin && /^https?:\/\//.test(origin) ? origin : siteConfig.url;
}

// Al volver del enlace o del proveedor, se sigue en el idioma en que se pidió entrar.
// El enlace por correo vuelve por /auth/confirm (token_hash) y OAuth por /auth/callback (code).
async function returnUrl(
  route: "/auth/confirm" | "/auth/callback",
  next: string,
): Promise<string> {
  const url = new URL(route, await requestOrigin());
  const target = safeNextPath(next);
  const locale = toLocale(await getLocale());
  const path = splitLocale(target).locale ? target : withLocale(locale, target);
  url.searchParams.set("next", path);
  return url.toString();
}

export async function signInWithEmail(
  _prev: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const t = await getTranslations("login");
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) {
    return { status: "error", message: t("invalidEmail") };
  }
  // Por IP y por email: frena tanto los envíos masivos como el acoso a una cuenta.
  const allowed =
    (await limitByIp(RATE_LIMITS.loginIp)) &&
    (await rateLimit(RATE_LIMITS.loginEmail, parsed.data.toLowerCase())).ok;
  if (!allowed) return { status: "error", message: t("tooMany") };

  const supabase = await createClient();
  if (!supabase) return { status: "error", message: t("errorConfig") };

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      emailRedirectTo: await returnUrl(
        "/auth/confirm",
        String(formData.get("next") ?? "/"),
      ),
    },
  });
  if (error) {
    const message = error.status === 429 ? t("tooMany") : t("sendFailed");
    return { status: "error", message };
  }
  return { status: "sent", email: parsed.data };
}

export async function signInWithProvider(formData: FormData): Promise<void> {
  const to = await localePath();
  const provider = providerSchema.safeParse(formData.get("provider"));
  const next = safeNextPath(formData.get("next"));
  if (!provider.success) redirect(to("/login?error=provider"));
  if (!(await limitByIp(RATE_LIMITS.loginIp)))
    redirect(to("/login?error=rate"));

  const supabase = await createClient();
  if (!supabase) redirect(to("/login?error=config"));

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: provider.data,
    options: { redirectTo: await returnUrl("/auth/callback", next) },
  });
  if (error || !data.url) redirect(to("/login?error=provider"));
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const to = await localePath();
  const supabase = await createClient();
  await supabase?.auth.signOut();
  redirect(to("/"));
}
