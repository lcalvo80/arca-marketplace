import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { NewTicketForm } from "@/components/support/ticket-forms";
import { toLocale } from "@/lib/i18n/locale";
import { requireUser } from "@/lib/supabase/session";
import { TICKET_CATEGORIES, type TicketCategory } from "@/lib/support/tickets";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/account/tickets/nuevo">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "support",
  });
  return { title: t("newTitle"), robots: { index: false } };
}

const UUID = /^[0-9a-f-]{36}$/i;

function one(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v && UUID.test(v) ? v : undefined;
}

function category(
  value: string | string[] | undefined,
): TicketCategory | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return TICKET_CATEGORIES.find((c) => c === v);
}

/**
 * Caso nuevo (SUP-03). La guía de instalación y los pedidos enlazan aquí con
 * `?artifact=&version=&order=&tema=` para que el caso llegue con contexto.
 */
export default async function NewTicketPage({
  searchParams,
}: PageProps<"/[locale]/account/tickets/nuevo">) {
  const t = await getTranslations("support");
  return (
    <PageShell>
      <div className="mb-8 space-y-2">
        <h1 className="text-4xl font-semibold">{t("newTitle")}</h1>
        <p className="text-muted-foreground">{t("newLead")}</p>
      </div>
      <Suspense fallback={<PageSkeleton />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Form({
  searchParams,
}: Pick<PageProps<"/[locale]/account/tickets/nuevo">, "searchParams">) {
  await requireUser("/account/tickets/nuevo");
  const sp = await searchParams;
  return (
    <NewTicketForm
      category={category(sp.tema)}
      artifactId={one(sp.artifact)}
      versionId={one(sp.version)}
      orderId={one(sp.order)}
    />
  );
}
