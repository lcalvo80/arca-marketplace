import { authorizedCron } from "@/lib/security/cron";
import { escalateOverdueTickets } from "@/lib/email/notify";

/*
 * Cada hora: los casos compartidos con un creador que no respondió en su plazo
 * vuelven a soporte con prioridad alta (VEN-06). Exige
 * `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: Request) {
  if (!authorizedCron(request.headers.get("authorization")))
    return new Response("No autorizado", { status: 401 });
  const escalated = await escalateOverdueTickets();
  return Response.json({ escalated });
}
