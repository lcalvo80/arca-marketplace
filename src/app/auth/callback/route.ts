import type { NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/access";
import { finishSignIn } from "@/lib/auth/finish-sign-in";
import { createClient } from "@/lib/supabase/server";

/**
 * Vuelta de OAuth (Google, GitHub) y de los enlaces de cambio de correo, con
 * `code` PKCE: solo funciona en el navegador que lo pidió. Los enlaces de
 * acceso por correo vuelven por `/auth/confirm`.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const supabase = await createClient();
  const result = await supabase?.auth.exchangeCodeForSession(
    searchParams.get("code") ?? "",
  );
  return finishSignIn(request, supabase, result, next);
}
