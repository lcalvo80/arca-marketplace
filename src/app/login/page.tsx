import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { safeNextPath } from "@/lib/auth/access";
import { readSupabaseConfig } from "@/lib/supabase/config";
import { signInWithProvider } from "./actions";
import { EmailLoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entra en Arca con un enlace mágico, Google o GitHub.",
  robots: { index: false },
};

const ERRORS: Record<string, string> = {
  callback: "El enlace no es válido o ha caducado. Pide uno nuevo.",
  provider: "No hemos podido conectar con ese proveedor. Prueba con el email.",
  config: "El acceso aún no está disponible en este entorno.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <SiteHeader />
      <main className="bg-hero-grain flex flex-1 items-center justify-center px-4 py-16">
        <div className="bg-card w-full max-w-sm space-y-6 rounded-3xl border p-6 shadow-[var(--shadow-soft)] sm:p-8">
          <div className="space-y-2 text-center">
            <Logo variant="symbol" className="mx-auto size-10" title="" />
            <h1 className="text-2xl font-semibold">Entra en Arca</h1>
            <p className="text-muted-foreground text-sm">
              Sin contraseñas. Si no tienes cuenta, se crea al entrar.
            </p>
          </div>
          <Suspense fallback={<Skeleton className="h-48 w-full rounded-2xl" />}>
            <LoginOptions searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

async function LoginOptions({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNextPath(
    typeof params.next === "string" ? params.next : "/",
  );
  const errorKey = typeof params.error === "string" ? params.error : null;
  const configured = readSupabaseConfig() !== null;
  const error = !configured
    ? ERRORS.config
    : errorKey
      ? ERRORS[errorKey]
      : null;

  return (
    <div className="space-y-6">
      {error ? (
        <p
          role="alert"
          className="border-destructive/40 text-destructive rounded-2xl border p-3 text-center text-sm"
        >
          {error}
        </p>
      ) : null}
      <EmailLoginForm next={next} />
      <div className="flex items-center gap-3" aria-hidden>
        <Separator className="flex-1" />
        <span className="text-muted-foreground text-xs">o</span>
        <Separator className="flex-1" />
      </div>
      <form action={signInWithProvider} className="grid gap-2">
        <input type="hidden" name="next" value={next} />
        <Button type="submit" name="provider" value="google" variant="outline">
          Continuar con Google
        </Button>
        <Button type="submit" name="provider" value="github" variant="outline">
          Continuar con GitHub
        </Button>
      </form>
    </div>
  );
}
