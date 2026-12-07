/**
 * Cabeceras de seguridad de toda la web (salvo /preview, que lleva las suyas:
 * ver src/lib/preview/response.ts). Sin nonces, para que las páginas sigan
 * siendo estáticas: Next.js necesita 'unsafe-inline' en scripts y estilos.
 */

type CspOptions = {
  /** URL del proyecto de Supabase: el navegador sube archivos ahí. */
  supabaseUrl?: string;
  /** Entorno de Vercel: en las previews se permite la barra de comentarios. */
  vercelEnv?: string;
  dev?: boolean;
  /** Orígenes de servicios externos activos (Sentry, PostHog). */
  extra?: { connect: string[]; script: string[] };
};

function origin(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export function contentSecurityPolicy({
  supabaseUrl,
  vercelEnv,
  dev = false,
  extra = { connect: [], script: [] },
}: CspOptions): string {
  const supabase = origin(supabaseUrl);
  const vercelLive = vercelEnv === "preview" ? ["https://vercel.live"] : [];
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'"] : []),
      ...vercelLive,
      ...extra.script,
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https://*.supabase.co"],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      ...(supabase ? [supabase] : []),
      ...vercelLive,
      ...extra.connect,
    ],
    // La única web que se incrusta es la vista previa, servida desde /preview.
    "frame-src": ["'self'", ...vercelLive],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    // Formularios sin JavaScript: el pago se abre en Stripe y la descarga en Supabase.
    "form-action": [
      "'self'",
      "https://checkout.stripe.com",
      "https://connect.stripe.com",
      ...(supabase ? [supabase] : []),
    ],
    "frame-ancestors": ["'none'"],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
  };
  const parts = Object.entries(directives).map(
    ([name, values]) => `${name} ${values.join(" ")}`,
  );
  if (!dev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(
  options: CspOptions,
): { key: string; value: string }[] {
  return [
    {
      key: "Content-Security-Policy",
      value: contentSecurityPolicy(options),
    },
    // Dos años, con subdominios. Vercel solo sirve HTTPS.
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
