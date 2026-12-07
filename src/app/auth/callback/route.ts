import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/access";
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

  return NextResponse.redirect(
    new URL(ok ? next : "/login?error=callback", request.url),
  );
}
