import { reportError } from "@/lib/observability/report";
import { sweepUploads } from "@/lib/scanner/deps";
import { authorizedCron } from "@/lib/security/cron";

/*
 * Cada hora: retoma los análisis de paquetes que quedaron a medias y borra los
 * restos de la cuarentena (MOD-01). Exige `Authorization: Bearer <CRON_SECRET>`.
 * Repetirla es seguro.
 */
export const maxDuration = 300;

export async function GET(request: Request) {
  if (!authorizedCron(request.headers.get("authorization")))
    return new Response("No autorizado", { status: 401 });
  try {
    // Deja de empezar análisis con margen para terminar el último.
    const result = await sweepUploads(Date.now() + 120_000);
    return Response.json(result ?? { skipped: "sin clave de servidor" });
  } catch (error) {
    await reportError(error, "package-scan");
    return Response.json({ error: "No se pudo completar" }, { status: 500 });
  }
}
