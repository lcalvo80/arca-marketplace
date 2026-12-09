import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Las rutas programadas son públicas: exigen `Bearer <CRON_SECRET>`. */
export function authorizedCron(header: string | null): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 16 || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
