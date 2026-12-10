import { after, NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/access";
import { refFromPath } from "@/lib/attribution";
import { notifyWelcome } from "@/lib/email/notify";
import { recordReferral } from "@/lib/growth/referral";
import { splitLocale, withLocale } from "@/lib/i18n/locale";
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
  if (ok && userId) {
    after(() => notifyWelcome(userId));
    // Invitación (?ref= en la ruta de vuelta): solo cuenta en cuentas nuevas.
    const ref = refFromPath(next);
    if (ref) after(() => recordReferral(userId, ref));
  }

  // Enlace ya usado, caducado o abierto en otro navegador, pero este navegador
  // ya tiene sesión: no tiene sentido mostrar el error; seguimos adelante.
  if (!ok && supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) return NextResponse.redirect(new URL(next, request.url));
  }

  // Si falla, al login en el idioma de la ruta pedida (o en el del visitante, vía proxy).
  const { locale } = splitLocale(next);
  const failure = "/login?error=callback";
  return NextResponse.redirect(
    new URL(
      ok ? next : locale ? withLocale(locale, failure) : failure,
      request.url,
    ),
  );
}
