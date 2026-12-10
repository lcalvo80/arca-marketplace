import { loginPath } from "@/lib/auth/access";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

/**
 * IAM-02: descarga en JSON de todo lo que Glivik guarda de la persona con
 * sesión. Nunca incluye datos de terceros (de sus ventas, solo importes).
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase)
    return new Response("Servicio no configurado", { status: 503 });
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId)
    return Response.redirect(
      new URL(loginPath("/account/settings"), request.url),
      303,
    );
  if (!(await limitByUser(RATE_LIMITS.export, userId)))
    return new Response(
      "Demasiadas exportaciones. Inténtalo dentro de un rato.",
      {
        status: 429,
      },
    );
  const { data, error } = await supabase.rpc("my_data_export");
  if (error || !data)
    return new Response("No se pudo preparar la exportación", { status: 500 });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="glivik-mis-datos-${day}.json"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
