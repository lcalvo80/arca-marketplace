"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";
import { safeNextPath } from "@/lib/auth/access";
import {
  emailSchema,
  providerSchema,
  type LoginFormState,
} from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/server";

// Origen de la petición (sirve en local, en previews y en producción).
async function requestOrigin(): Promise<string> {
  const origin = (await headers()).get("origin");
  return origin && /^https?:\/\//.test(origin) ? origin : siteConfig.url;
}

async function callbackUrl(next: string): Promise<string> {
  const url = new URL("/auth/callback", await requestOrigin());
  const target = safeNextPath(next);
  if (target !== "/") url.searchParams.set("next", target);
  return url.toString();
}

const NOT_CONFIGURED = "El acceso aún no está disponible en este entorno.";

export async function signInWithEmail(
  _prev: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Email no válido.",
    };
  }

  const supabase = await createClient();
  if (!supabase) return { status: "error", message: NOT_CONFIGURED };

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      emailRedirectTo: await callbackUrl(String(formData.get("next") ?? "/")),
    },
  });
  if (error) {
    const message =
      error.status === 429
        ? "Has pedido demasiados enlaces. Espera unos minutos y vuelve a probar."
        : "No hemos podido enviar el enlace. Inténtalo de nuevo.";
    return { status: "error", message };
  }
  return { status: "sent", email: parsed.data };
}

export async function signInWithProvider(formData: FormData): Promise<void> {
  const provider = providerSchema.safeParse(formData.get("provider"));
  const next = safeNextPath(formData.get("next"));
  if (!provider.success) redirect("/login?error=provider");

  const supabase = await createClient();
  if (!supabase) redirect("/login?error=config");

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: provider.data,
    options: { redirectTo: await callbackUrl(next) },
  });
  if (error || !data.url) redirect("/login?error=provider");
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  redirect("/");
}
