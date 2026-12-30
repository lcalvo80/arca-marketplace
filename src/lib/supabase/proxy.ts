import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  decideAccess,
  isRole,
  loginPath,
  needsRole,
  requiredRoles,
  type Role,
} from "@/lib/auth/access";
import { withLocale, type Locale } from "@/lib/i18n/locale";
import type { Database } from "./database.types";
import { readSupabaseConfig } from "./config";

/**
 * Refresca la sesión de Supabase en cada petición y aplica las reglas de acceso por rol.
 * Las páginas protegidas vuelven a comprobarlo en el servidor (defensa en profundidad).
 * `localized` indica el idioma de la URL y la ruta sin prefijo (`/en/library` → `/library`).
 */
export async function updateSession(
  request: NextRequest,
  localized?: { locale: Locale; path: string },
) {
  const { search } = request.nextUrl;
  const pathname = localized?.path ?? request.nextUrl.pathname;
  const localize = (path: string) =>
    localized ? withLocale(localized.locale, path) : path;
  const config = readSupabaseConfig();
  const protectedRoute = localized ? requiredRoles(pathname) !== null : false;

  if (!config) {
    // Sin Supabase no hay sesiones: las rutas protegidas van al login, que lo explica.
    return protectedRoute
      ? redirectTo(request, localize(loginPath(pathname + search)))
      : NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(
    config.url,
    config.publishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet)
            request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet)
            response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers ?? {}))
            response.headers.set(key, value);
        },
      },
    },
  );

  // getClaims valida el token (no basta con leer la cookie) y lo refresca si caduca.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub ?? null;
  if (!protectedRoute) return response;

  let role: Role | null = null;
  if (userId && !needsRole(pathname)) {
    // Basta con tener sesión: la página comprueba la cuenta y sus permisos.
    role = "buyer";
  } else if (userId) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    role = isRole(profile?.role) ? profile.role : "buyer";
  }

  const decision = decideAccess(pathname, role);
  if (decision.type === "login")
    return redirectTo(
      request,
      localize(loginPath(pathname + search)),
      response,
    );
  if (decision.type === "forbidden")
    return redirectTo(request, localize(decision.redirectTo), response);
  return response;
}

// Redirige conservando las cookies de sesión refrescadas.
function redirectTo(request: NextRequest, path: string, from?: NextResponse) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  from?.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
