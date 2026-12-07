import "server-only";
import { headers } from "next/headers";
import { clientIp, rateLimit, type RateLimitRule } from "./rate-limit";

/** Límite por IP para acciones de servidor (login, lista de espera…). */
export async function limitByIp(rule: RateLimitRule): Promise<boolean> {
  const ip = clientIp(await headers());
  return (await rateLimit(rule, ip)).ok;
}

/** Límite por usuario (subidas, descargas, pagos, valoraciones). */
export async function limitByUser(
  rule: RateLimitRule,
  userId: string,
): Promise<boolean> {
  return (await rateLimit(rule, userId)).ok;
}
