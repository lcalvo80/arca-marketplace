import { after, NextResponse, type NextRequest } from "next/server";
import { refFromPath } from "@/lib/attribution";
import { notifyWelcome } from "@/lib/email/notify";
import { recordReferral } from "@/lib/growth/referral";
import { splitLocale, withLocale } from "@/lib/i18n/locale";
import type { createClient } from "@/lib/supabase/server";

type Supabase = NonNullable<Awaited<ReturnType<typeof createClient>>>;
type AuthResult = {
  data: { user: { id: string } | null };
  error: unknown;
};

/**
 * Final común de las dos vueltas del login (`/auth/confirm` y `/auth/callback`):
 * avisos de bienvenida e invitación y redirección a la ruta interna pedida.
 * `next` ya viene saneado con `safeNextPath`.
 */
export async function finishSignIn(
  request: NextRequest,
  supabase: Supabase | null,
  result: AuthResult | undefined,
  next: string,
): Promise<NextResponse> {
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
