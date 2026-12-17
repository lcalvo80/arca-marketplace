/**
 * Límite de peticiones por ventana fija. Con Upstash Redis configurado
 * (UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN) el contador es común a
 * todas las instancias; sin él se cuenta en la memoria de cada instancia, que
 * frena abusos sencillos pero no es exacto. Si Redis falla, se deja pasar:
 * un fallo del limitador no debe tumbar la web.
 */

export type RateLimitRule = {
  /** Nombre corto de lo que se limita (login, upload…). */
  name: string;
  /** Peticiones permitidas por ventana. */
  limit: number;
  /** Duración de la ventana, en segundos. */
  windowSeconds: number;
};

export type RateLimitResult = { ok: boolean; retryAfterSeconds: number };

export const RATE_LIMITS = {
  loginIp: { name: "login-ip", limit: 10, windowSeconds: 600 },
  loginEmail: { name: "login-email", limit: 5, windowSeconds: 600 },
  upload: { name: "upload", limit: 60, windowSeconds: 3600 },
  download: { name: "download", limit: 30, windowSeconds: 600 },
  checkout: { name: "checkout", limit: 10, windowSeconds: 600 },
  webhook: { name: "webhook", limit: 300, windowSeconds: 60 },
  waitlist: { name: "waitlist", limit: 5, windowSeconds: 3600 },
  waitlistSurvey: { name: "waitlist-survey", limit: 5, windowSeconds: 3600 },
  review: { name: "review", limit: 20, windowSeconds: 3600 },
  export: { name: "export", limit: 5, windowSeconds: 3600 },
  account: { name: "account", limit: 10, windowSeconds: 600 },
  support: { name: "support", limit: 5, windowSeconds: 3600 },
  supportReply: { name: "support-reply", limit: 30, windowSeconds: 600 },
  report: { name: "report", limit: 10, windowSeconds: 3600 },
} as const satisfies Record<string, RateLimitRule>;

type Counter = (key: string, windowSeconds: number) => Promise<number>;

// --- Contador en memoria ---------------------------------------------------

const memory = new Map<string, { count: number; expires: number }>();

export function memoryCounter(now: () => number = Date.now): Counter {
  return async (key, windowSeconds) => {
    const t = now();
    if (memory.size > 10_000) {
      for (const [k, v] of memory) if (v.expires <= t) memory.delete(k);
    }
    const entry = memory.get(key);
    if (!entry || entry.expires <= t) {
      memory.set(key, { count: 1, expires: t + windowSeconds * 1000 });
      return 1;
    }
    entry.count += 1;
    return entry.count;
  };
}

export function resetMemoryCounter(): void {
  memory.clear();
}

// --- Contador en Upstash Redis (API REST, sin dependencias) ----------------

export function upstashCounter(
  url: string,
  token: string,
  fetcher: typeof fetch = fetch,
): Counter {
  return async (key, windowSeconds) => {
    const res = await fetcher(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, String(windowSeconds), "NX"],
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) throw new Error(`Upstash respondió ${res.status}`);
    const body = (await res.json()) as { result?: unknown; error?: string }[];
    const count = body[0]?.result;
    if (typeof count !== "number") throw new Error("Respuesta de Upstash rara");
    return count;
  };
}

function defaultCounter(): Counter {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? upstashCounter(url, token) : memoryCounter();
}

/**
 * Cuenta una petición de `id` (IP o usuario) contra la regla y dice si pasa.
 * La clave incluye la ventana, así que cada ventana empieza de cero.
 */
export async function rateLimit(
  rule: RateLimitRule,
  id: string,
  options: { counter?: Counter; now?: number } = {},
): Promise<RateLimitResult> {
  const now = options.now ?? Date.now();
  const window = Math.floor(now / 1000 / rule.windowSeconds);
  const key = `glivik:rl:${rule.name}:${id}:${window}`;
  const retryAfterSeconds = Math.max(
    1,
    (window + 1) * rule.windowSeconds - Math.floor(now / 1000),
  );
  try {
    const count = await (options.counter ?? defaultCounter())(
      key,
      rule.windowSeconds,
    );
    return { ok: count <= rule.limit, retryAfterSeconds };
  } catch (error) {
    console.error("[rate-limit] contador no disponible", {
      rule: rule.name,
      message: error instanceof Error ? error.message : String(error),
    });
    return { ok: true, retryAfterSeconds: 0 };
  }
}

/** IP del cliente según las cabeceras del proxy de Vercel. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "desconocida";
}
