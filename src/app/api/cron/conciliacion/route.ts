import { reportError } from "@/lib/observability/report";
import { authorizedCron } from "@/lib/security/cron";
import { getStripe } from "@/lib/stripe/client";
import { runReconciliation } from "@/lib/stripe/reconcile";
import { reconcileDeps } from "@/lib/stripe/reconcile-deps";
import { createAdminClient } from "@/lib/supabase/admin";

/*
 * Cada día: recupera los pagos atascados (ORD-04) y concilia Stripe con los
 * pedidos y el libro contable (PAY-05). Solo lee de Stripe; las diferencias
 * quedan como incidencias en /admin/contabilidad. Exige
 * `Authorization: Bearer <CRON_SECRET>`. Repetirla es seguro.
 */
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!authorizedCron(request.headers.get("authorization")))
    return new Response("No autorizado", { status: 401 });
  const stripe = getStripe();
  const db = createAdminClient();
  if (!stripe || !db) return Response.json({ skipped: "pagos apagados" });

  try {
    const result = await runReconciliation(
      reconcileDeps(db, stripe),
      new Date(),
    );
    if (result.failures.length > 0 || result.open > 0) {
      // Sin datos personales: solo cifras. Área de dinero: dispara la alerta.
      await reportError(
        new Error(
          `Conciliación: ${result.open} incidencias abiertas, ${result.failures.length} fallos`,
        ),
        "reconciliation",
        {
          open: String(result.open),
          failures: String(result.failures.length),
        },
      );
    }
    return Response.json({
      checked: result.checked,
      recovered: result.recovered,
      found: result.found,
      open: result.open,
      failures: result.failures.length,
    });
  } catch (error) {
    await reportError(error, "reconciliation");
    return Response.json({ error: "No se pudo conciliar" }, { status: 500 });
  }
}
