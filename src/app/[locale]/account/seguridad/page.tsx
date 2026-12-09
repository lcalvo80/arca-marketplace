import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { safeNextPath } from "@/lib/auth/access";
import { needsMfa } from "@/lib/auth/staff";
import { toLocale } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";
import { getStaffAccess, requireUser } from "@/lib/supabase/session";
import { removeFactor } from "./actions";
import { EnrollMfa, VerifyMfa } from "./mfa-forms";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/account/seguridad">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "security",
  });
  return { title: t("title"), robots: { index: false } };
}

/** Verificación en dos pasos (IAM-04): obligatoria para el equipo interno. */
export default async function SecurityPage({
  searchParams,
}: PageProps<"/[locale]/account/seguridad">) {
  const t = await getTranslations("security");
  return (
    <PageShell>
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="space-y-2">
          <h1 className="text-4xl font-semibold">{t("title")}</h1>
          <p className="text-muted-foreground">{t("lead")}</p>
        </header>
        <Suspense fallback={<PageSkeleton />}>
          <Mfa searchParams={searchParams} />
        </Suspense>
      </div>
    </PageShell>
  );
}

async function Mfa({
  searchParams,
}: Pick<PageProps<"/[locale]/account/seguridad">, "searchParams">) {
  await requireUser("/account/seguridad");
  const [t, supabase, access, sp] = await Promise.all([
    getTranslations("security"),
    createClient(),
    getStaffAccess(),
    searchParams,
  ]);
  if (!supabase) return null;
  const next = safeNextPath(Array.isArray(sp.next) ? sp.next[0] : sp.next, "");
  const [{ data: factors }, { data: aal }] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);
  const factor = factors?.totp[0];
  const verified = aal?.currentLevel === "aal2";

  return (
    <section className="bg-card space-y-4 rounded-2xl border p-6">
      {needsMfa(access) ? (
        <p role="status" className="font-medium">
          {t("staffRequired")}
        </p>
      ) : null}
      {!factor ? (
        <>
          <p>{t("off")}</p>
          <EnrollMfa next={next} />
        </>
      ) : verified ? (
        <>
          <p className="font-medium">{t("on")}</p>
          <form action={removeFactor}>
            <input type="hidden" name="factorId" value={factor.id} />
            <Button type="submit" variant="outline">
              {t("disable")}
            </Button>
          </form>
          <p className="text-muted-foreground text-sm">{t("disableHint")}</p>
        </>
      ) : (
        <>
          <p>{t("verifyLead")}</p>
          <VerifyMfa factorId={factor.id} next={next} />
        </>
      )}
    </section>
  );
}
