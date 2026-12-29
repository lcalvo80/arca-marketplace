import { financeCsv } from "@/lib/admin/indicators";
import { createClient } from "@/lib/supabase/server";

/**
 * GTM-04: informe económico de los últimos 12 meses en CSV. Solo finanzas y
 * admin: lo comprueba la base de datos, que además anota la descarga (ADM-01).
 */
export async function GET() {
  const supabase = await createClient();
  if (!supabase)
    return new Response("Servicio no configurado", { status: 503 });
  // Primero se anota: sin constancia no hay informe.
  const { error: denied } = await supabase.rpc("admin_log_kpi_export");
  if (denied) return new Response("No autorizado", { status: 403 });
  const { data, error } = await supabase.rpc("admin_finance_kpis", {
    month_count: 12,
  });
  if (error)
    return new Response("No se ha podido preparar el informe", { status: 500 });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(financeCsv(data), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="glivik-indicadores-${day}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
