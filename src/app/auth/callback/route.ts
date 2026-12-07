import { after, NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/access";
import { notifyWelcome } from "@/lib/email/notify";
import { createClient } from "@/lib/supabase/server";

/**
 * Vuelta del login (enlace mágico u OAuth, ambos con PKCE). Supabase valida el
 * código; si es válido crea la sesión y redirigimos a la ruta interna pedida.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));

  const supabase = await createClient();
  const result = await supabase?.auth.exchangeCodeForSession(
    searchParams.get("code") ?? "",
  );
  const ok = result !== undefined && result.error === null;
  const userId = result?.data.user?.id;
  // Bienvenida la primera vez que alguien entra (después de responder).
  if (ok && userId) after(() => notifyWelcome(userId));

  return NextResponse.redirect(
    new URL(ok ? next : "/login?error=callback", request.url),
  );
}
