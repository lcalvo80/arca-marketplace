import { sendWeeklySummaries } from "@/lib/email/notify";
import { authorizedCron } from "@/lib/security/cron";

/*
 * Resumen semanal a los creadores. Lo llama la programación de Vercel
 * (`schedules` en vercel.json) los lunes. La ruta es pública, así que exige
 * `Authorization: Bearer <CRON_SECRET>`; sin ese secreto no hace nada.
 */
export async function GET(request: Request) {
  if (!authorizedCron(request.headers.get("authorization")))
    return new Response("No autorizado", { status: 401 });
  const sent = await sendWeeklySummaries();
  return Response.json({ sent });
}
