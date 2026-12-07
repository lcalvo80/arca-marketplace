import { NextResponse, type NextRequest } from "next/server";
import {
  isLocalizedPath,
  LOCALE_COOKIE,
  negotiateLocale,
  splitLocale,
  withLocale,
} from "@/lib/i18n/locale";
import { LOCALE_HEADER } from "@/lib/i18n/server-locale";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // La cabecera interna de idioma nunca puede venir del cliente.
  request.headers.delete(LOCALE_HEADER);
  if (!isLocalizedPath(pathname)) return updateSession(request);

  const { locale, path } = splitLocale(pathname);
  if (!locale) {
    // URL sin idioma: a la versión del idioma preferido (cookie del selector o navegador).
    const target = negotiateLocale(
      request.headers.get("accept-language"),
      request.cookies.get(LOCALE_COOKIE)?.value,
    );
    const url = request.nextUrl.clone();
    url.pathname = withLocale(target, pathname);
    return NextResponse.redirect(url);
  }

  request.headers.set(LOCALE_HEADER, locale);
  const response = await updateSession(request, { locale, path });
  // Recuerda el idioma de la última página vista: así las redirecciones internas
  // sin prefijo (p. ej. tras una acción) no cambian el idioma de quien navega.
  if (request.cookies.get(LOCALE_COOKIE)?.value !== locale) {
    response.cookies.set(LOCALE_COOKIE, locale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }
  return response;
}

export const config = {
  matcher: [
    // Todo menos estáticos, imágenes optimizadas, iconos, marca, healthcheck y vistas previas
    // (las vistas previas nunca deben recibir ni refrescar cookies de sesión).
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|manifest.webmanifest|brand/|api/health|preview/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
};
