// Reglas de acceso por ruta y rol. Lógica pura: la usan el proxy y las páginas.

export type Role = "buyer" | "creator" | "admin";

type Rule = { prefix: string; roles: readonly Role[] };

// Orden: de más específica a más general.
const RULES: readonly Rule[] = [
  // La administración la decide la página según los roles internos (PRO-05).
  { prefix: "/admin", roles: ["buyer", "creator", "admin"] },
  { prefix: "/dashboard", roles: ["creator", "admin"] },
  { prefix: "/library", roles: ["buyer", "creator", "admin"] },
  { prefix: "/pedidos", roles: ["buyer", "creator", "admin"] },
  { prefix: "/favoritos", roles: ["buyer", "creator", "admin"] },
  { prefix: "/comprar", roles: ["buyer", "creator", "admin"] },
  { prefix: "/onboarding", roles: ["buyer", "creator", "admin"] },
  { prefix: "/account", roles: ["buyer", "creator", "admin"] },
];

function matches(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** Roles permitidos en una ruta, o `null` si es pública. */
export function requiredRoles(pathname: string): readonly Role[] | null {
  return RULES.find((rule) => matches(pathname, rule.prefix))?.roles ?? null;
}

/** ¿La ruta depende del rol, o basta con haber iniciado sesión? */
export function needsRole(pathname: string): boolean {
  const roles = requiredRoles(pathname);
  return roles !== null && !roles.includes("buyer");
}

export type AccessDecision =
  | { type: "allow" }
  | { type: "login" }
  | { type: "forbidden"; redirectTo: string };

/**
 * Decide qué hacer con una petición.
 * - Sin sesión en ruta protegida → login.
 * - Con sesión pero sin rol → a un sitio útil (un buyer en /dashboard va a «Hazte creador»).
 */
export function decideAccess(
  pathname: string,
  role: Role | null,
): AccessDecision {
  const roles = requiredRoles(pathname);
  if (!roles) return { type: "allow" };
  if (!role) return { type: "login" };
  if (roles.includes(role)) return { type: "allow" };
  if (matches(pathname, "/dashboard")) {
    return { type: "forbidden", redirectTo: "/onboarding/creador" };
  }
  return { type: "forbidden", redirectTo: "/" };
}

export function isRole(value: unknown): value is Role {
  return value === "buyer" || value === "creator" || value === "admin";
}

/**
 * Ruta interna segura para volver tras el login. Evita redirecciones abiertas
 * (`//evil.com`, `https://…`, `/\evil.com`).
 */
export function safeNextPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || value.length > 512) return fallback;
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  ) {
    return fallback;
  }
  if (/[\u0000-\u001f]/.test(value)) return fallback;
  try {
    const url = new URL(value, "http://glivik.local");
    if (url.origin !== "http://glivik.local") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** URL de /login que vuelve a la ruta pedida. */
export function loginPath(next: string): string {
  const target = safeNextPath(next);
  return target === "/"
    ? "/login"
    : `/login?next=${encodeURIComponent(target)}`;
}
