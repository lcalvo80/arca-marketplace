import { timingSafeEqual } from "node:crypto";
import { sendWeeklySummaries } from "@/lib/email/notify";

/*
 * Resumen semanal a los creadores. Lo llama la programación de Vercel
 * (`schedules` en vercel.json) los lunes. La ruta es pública, así que exige
 * `Authorization: Bearer <CRON_SECRET>`; sin ese secreto no hace nada.
 */

function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 16 || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!authorized(request.headers.get("authorization")))
    return new Response("No autorizado", { status: 401 });
  const sent = await sendWeeklySummaries();
  return Response.json({ sent });
}
