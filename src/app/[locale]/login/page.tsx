import { toLocale } from "@/lib/i18n/locale";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { enabledOAuthProviders } from "@/lib/supabase/providers";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SubmitButton } from "@/components/ui/submit-button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { safeNextPath } from "@/lib/auth/access";
import { readSupabaseConfig } from "@/lib/supabase/config";
import { signInWithProvider } from "./actions";
import { EmailLoginForm } from "./login-form";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "login",
  });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    robots: { index: false },
  };
}

const ERRORS = {
  callback: "errorCallback",
  provider: "errorProvider",
  config: "errorConfig",
  rate: "tooMany",
} as const;

function isErrorKey(key: string | null): key is keyof typeof ERRORS {
  return key !== null && Object.hasOwn(ERRORS, key);
}

export default async function LoginPage({
  searchParams,
}: PageProps<"/[locale]/login">) {
  const t = await getTranslations("login");
  return (
    <>
      <SiteHeader />
      <main
        id="contenido"
        tabIndex={-1}
        className="bg-hero-grain flex flex-1 items-center justify-center px-4 py-16 outline-none"
      >
        <div className="bg-card w-full max-w-sm space-y-6 rounded-3xl border p-6 shadow-[var(--shadow-soft)] sm:p-8">
          <div className="space-y-2 text-center">
            <Logo variant="symbol" className="mx-auto size-10" title="" />
            <h1 className="text-2xl font-semibold">{t("title")}</h1>
            <p className="text-muted-foreground text-sm">{t("lead")}</p>
          </div>
          <Suspense fallback={<Skeleton className="h-48 w-full rounded-2xl" />}>
            <LoginOptions searchParams={searchParams} />
          </Suspense>
          <p className="text-muted-foreground text-center text-xs">
            {t.rich("legal", {
              terms: (chunks) => (
                <Link href="/legal/terminos" className="text-link underline">
                  {chunks}
                </Link>
              ),
              privacy: (chunks) => (
                <Link href="/legal/privacidad" className="text-link underline">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

async function LoginOptions({
  searchParams,
}: Pick<PageProps<"/[locale]/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNextPath(
    typeof params.next === "string" ? params.next : "/",
  );
  const errorKey = typeof params.error === "string" ? params.error : null;
  const configured = readSupabaseConfig() !== null;
  const t = await getTranslations("login");
  const providers = configured ? await enabledOAuthProviders() : [];
  const error = !configured
    ? t(ERRORS.config)
    : isErrorKey(errorKey)
      ? t(ERRORS[errorKey])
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
      {/* Solo los proveedores activados en Supabase: un botón que no funciona confunde. */}
      {providers.length > 0 ? (
        <>
          <div className="flex items-center gap-3" aria-hidden>
            <Separator className="flex-1" />
            <span className="text-muted-foreground text-xs">{t("or")}</span>
            <Separator className="flex-1" />
          </div>
          <form action={signInWithProvider} className="grid gap-2">
            <input type="hidden" name="next" value={next} />
            {providers.map((p) => (
              <SubmitButton key={p} name="provider" value={p} variant="outline">
                {t(p)}
              </SubmitButton>
            ))}
          </form>
        </>
      ) : null}
    </div>
  );
}
