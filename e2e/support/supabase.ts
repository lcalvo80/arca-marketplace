import type { BrowserContext } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/*
 * Ayudas para las pruebas con sesión real. Solo se usan cuando hay un Supabase
 * de pruebas (local, con `supabase start`): E2E_SUPABASE_URL y su clave secreta.
 * Nunca apuntan a glivik-dev ni a producción.
 */

const url = process.env.E2E_SUPABASE_URL;
const publishableKey = process.env.E2E_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.E2E_SUPABASE_SECRET_KEY;

export const sessionsEnabled = Boolean(url && publishableKey && secretKey);

export const PASSWORD = "contraseña-de-pruebas-e2e";

let adminClient: SupabaseClient | null = null;
/** Cliente con la clave secreta: prepara datos saltándose RLS. */
export function admin(): SupabaseClient {
  if (!url || !secretKey) throw new Error("Faltan E2E_SUPABASE_URL y la clave");
  adminClient ??= createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}

/** Crea (o reutiliza) un usuario con contraseña y le da un rol. */
export async function ensureUser(
  email: string,
  role: "buyer" | "creator" | "admin" = "buyer",
): Promise<string> {
  const db = admin();
  const created = await db.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  let id = created.data.user?.id;
  if (!id) {
    const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
    id = data.users.find((u) => u.email === email)?.id;
    if (!id)
      throw new Error(`No se pudo crear ${email}: ${created.error?.message}`);
    await db.auth.admin.updateUserById(id, { password: PASSWORD });
  }
  const { error } = await db
    .from("profiles")
    .update({
      role,
      creator_since: role === "buyer" ? null : new Date().toISOString(),
      creator_agreement_at: role === "buyer" ? null : new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw new Error(`Perfil de ${email}: ${error.message}`);
  return id;
}

/**
 * Inicia sesión como lo haría la web (mismas cookies de @supabase/ssr) y las
 * copia al navegador de la prueba. Así no depende del correo ni de Google.
 */
export async function signIn(
  context: BrowserContext,
  email: string,
  baseURL: string,
): Promise<void> {
  if (!url || !publishableKey) throw new Error("Faltan las variables E2E");
  const jar: { name: string; value: string }[] = [];
  const client = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => jar,
      setAll: (cookies) => {
        for (const c of cookies) {
          const i = jar.findIndex((x) => x.name === c.name);
          if (i >= 0) jar.splice(i, 1);
          if (c.value) jar.push({ name: c.name, value: c.value });
        }
      },
    },
  });
  const { error } = await client.auth.signInWithPassword({
    email,
    password: PASSWORD,
  });
  if (error) throw new Error(`Login de ${email}: ${error.message}`);
  const { hostname } = new URL(baseURL);
  await context.addCookies(
    [
      ...jar,
      // Elección de cookies ya hecha: el aviso no tapa la página ni duplica botones.
      { name: "glivik_consent", value: "v1.analytics=0" },
    ].map((c) => ({
      name: c.name,
      value: c.value,
      domain: hostname,
      path: "/",
      httpOnly: false,
      secure: false,
      sameSite: "Lax" as const,
    })),
  );
}

/** Un correo único por prueba y proyecto, para que las pruebas no se pisen. */
export function uniqueEmail(prefix: string, project: string): string {
  return `${prefix}.${project}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;
}
