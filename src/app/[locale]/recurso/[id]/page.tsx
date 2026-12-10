import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { isUuid } from "@/lib/creator/paths";
import { toLocale } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/supabase/session";
import { AppealForm } from "./appeal-form";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/recurso/[id]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "appeal",
  });
  return { title: t("title"), robots: { index: false } };
}

/** Recurso contra una decisión de moderación (MOD-05). */
export default function AppealPage({
  params,
}: PageProps<"/[locale]/recurso/[id]">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Appeal params={params} />
      </Suspense>
    </PageShell>
  );
}

async function Appeal({
  params,
}: Pick<PageProps<"/[locale]/recurso/[id]">, "params">) {
  const { id } = await params;
  await requireUser(`/recurso/${id}`);
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const { data, error } = supabase
    ? await supabase.rpc("my_appeal", { target: id }).maybeSingle()
    : { data: null, error: null };
  if (error || !data) notFound();
  const t = await getTranslations("appeal");
  const format = await getFormatter();
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: "long", timeStyle: "short" });

  return (
    <section className="mx-auto max-w-lg space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">
          {t("lead", {
            number: data.number,
            title: data.artifact_title ?? "—",
          })}
        </p>
      </header>

      <section className="space-y-2 rounded-2xl border p-4">
        <h2 className="font-semibold">{t("decision")}</h2>
        <p className="text-sm">
          {data.status === "resolved"
            ? t("resolved")
            : data.status === "dismissed"
              ? t("dismissed")
              : t("pending")}
          {data.suspended ? ` ${t("suspended")}` : ""}
        </p>
        {data.decision ? (
          <p className="text-muted-foreground text-sm">{data.decision}</p>
        ) : null}
      </section>

      {data.appeal_status ? (
        <section role="status" className="space-y-2 rounded-2xl border p-4">
          <h2 className="font-semibold">{t("yours")}</h2>
          <p className="text-sm">
            {data.appeal_status === "open"
              ? t("open", { date: date(data.appeal_due_at ?? "") })
              : data.appeal_status === "overturned"
                ? t("overturned")
                : t("upheld")}
          </p>
          {data.appeal_decision ? (
            <p className="text-muted-foreground text-sm">
              {data.appeal_decision}
            </p>
          ) : null}
        </section>
      ) : data.can_appeal ? (
        <>
          <p className="text-sm">{t("how")}</p>
          <AppealForm target={id} />
        </>
      ) : (
        <p className="bg-muted rounded-xl border p-4 text-sm">{t("cannot")}</p>
      )}
    </section>
  );
}
