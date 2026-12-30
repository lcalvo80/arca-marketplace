import { toLocale } from "@/lib/i18n/locale";
import { DownloadIcon } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Link } from "@/i18n/navigation";
import { CLOSE_CONFIRMATION, signedInRecently } from "@/lib/account/reauth";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/supabase/session";
import { reauthenticate } from "./actions";
import {
  CloseAccountForm,
  EmailForm,
  EmailPrefsForm,
  ProfileForm,
} from "./forms";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/account/settings">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "account",
  });
  return { title: t("title"), robots: { index: false } };
}

export default async function AccountSettingsPage() {
  const t = await getTranslations("account");
  return (
    <PageShell>
      <h1 className="mb-8 text-4xl font-semibold">{t("title")}</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Settings />
      </Suspense>
    </PageShell>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="bg-card space-y-4 rounded-2xl border p-6"
    >
      <div className="space-y-1">
        <h2 id={id} className="text-xl font-semibold">
          {title}
        </h2>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/** IAM-02: datos, idioma, correo, preferencias, exportación y cierre. */
async function Settings() {
  await requireUser("/account/settings");
  const supabase = await createClient();
  const t = await getTranslations("account");
  const locale = await getLocale();
  if (!supabase) return null;
  const [{ data: account }, { data: auth }] = await Promise.all([
    supabase.rpc("my_account").maybeSingle(),
    supabase.auth.getClaims(),
  ]);
  if (!account) return null;
  const recent = auth?.claims ? signedInRecently(auth.claims) : false;
  const word = CLOSE_CONFIRMATION[locale === "en" ? "en" : "es"];

  const reauth = recent ? null : (
    <form action={reauthenticate} className="space-y-2">
      <p className="text-muted-foreground text-sm">{t("reauthNeeded")}</p>
      <SubmitButton variant="outline" size="sm">
        {t("reauthButton")}
      </SubmitButton>
    </form>
  );

  return (
    <div className="max-w-3xl space-y-6">
      {account.blocked_at ? (
        <div
          role="alert"
          className="border-destructive/40 bg-destructive/5 space-y-1 rounded-2xl border p-4 text-sm"
        >
          <p className="font-medium">{t("suspendedTitle")}</p>
          {account.suspension_reason ? (
            <p>{t("suspendedReason", { reason: account.suspension_reason })}</p>
          ) : null}
          <p>{t("suspendedRights")}</p>
          <Link href="/help" className="underline underline-offset-4">
            {t("suspendedAppeal")}
          </Link>
        </div>
      ) : null}

      <Section id="profile" title={t("profileTitle")}>
        <ProfileForm
          displayName={account.display_name ?? ""}
          country={account.country ?? ""}
          locale={account.locale}
        />
        <p className="text-muted-foreground text-sm">
          {t("username", { username: account.username })}
        </p>
      </Section>

      <Section
        id="email"
        title={t("emailTitle")}
        description={t("emailIntro", { email: account.email })}
      >
        {reauth}
        <EmailForm recent={recent} />
      </Section>

      <Section id="security" title={t("securityLink")}>
        <Button asChild variant="outline">
          <Link href="/account/seguridad">{t("securityLink")}</Link>
        </Button>
      </Section>
      <Section id="emails" title={t("prefsTitle")}>
        <EmailPrefsForm
          isCreator={account.role !== "buyer"}
          weeklySummary={account.weekly_summary}
          productUpdates={account.product_updates}
          marketing={account.marketing}
        />
      </Section>

      <Section id="data" title={t("dataTitle")} description={t("dataIntro")}>
        <Button asChild variant="outline">
          <a href="/account/settings/export" download>
            <DownloadIcon aria-hidden />
            {t("exportButton")}
          </a>
        </Button>
      </Section>

      {account.role !== "admin" ? (
        <Section id="close" title={t("closeTitle")}>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>{t("closeProfile")}</li>
            <li>{t("closeSales")}</li>
            <li>{t("closeKept")}</li>
            <li>{t("closeLibrary")}</li>
          </ul>
          {reauth}
          <CloseAccountForm recent={recent} word={word} />
        </Section>
      ) : null}
    </div>
  );
}
