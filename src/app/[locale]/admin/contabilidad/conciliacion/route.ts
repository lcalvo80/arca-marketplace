import { reconciliationCsv } from "@/lib/admin/reconciliation";
import { createClient } from "@/lib/supabase/server";

/**
 * PAY-05: informe CSV de las incidencias de conciliación (abiertas y en
 * espera, o todas con ?todas=1). Solo finanzas: lo comprueba la base de datos.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase)
    return new Response("Servicio no configurado", { status: 503 });
  const all = new URL(request.url).searchParams.get("todas") === "1";
  const { data, error } = await supabase.rpc("admin_reconciliation", {
    only_active: !all,
  });
  if (error) return new Response("No autorizado", { status: 403 });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(reconciliationCsv(data ?? []), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="glivik-conciliacion-${day}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
