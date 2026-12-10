import type { NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/access";
import { finishSignIn } from "@/lib/auth/finish-sign-in";
import { createClient } from "@/lib/supabase/server";

/** Tipos de enlace por correo que aceptamos (acceso y confirmación de alta). */
const EMAIL_TYPES = ["email", "magiclink", "signup"] as const;
type EmailType = (typeof EMAIL_TYPES)[number];
function emailType(value: string | null): EmailType {
  return EMAIL_TYPES.find((t) => t === value) ?? "email";
}

/**
 * Vuelta de los enlaces de acceso por correo, con `token_hash`: funciona en
 * cualquier navegador o dispositivo (en el móvil, el correo suele abrirlo en
 * otro navegador). Supabase comprueba el token; si es válido, crea la sesión.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const supabase = await createClient();
  const result = await supabase?.auth.verifyOtp({
    token_hash: searchParams.get("token_hash") ?? "",
    type: emailType(searchParams.get("type")),
  });
  return finishSignIn(request, supabase, result, next);
}
