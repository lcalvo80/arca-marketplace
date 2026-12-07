import { toLocale } from "@/lib/i18n/locale";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { PriceTag } from "@/components/marketplace/price-tag";
import { Button } from "@/components/ui/button";
import { getArtifact } from "@/lib/catalog/queries";
import { getBuyState } from "@/lib/purchase/state";
import { requireUser } from "@/lib/supabase/session";
import { CheckoutForm } from "./checkout-form";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/comprar/[slug]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "checkout",
  });
  return { title: t("title"), robots: { index: false } };
}

export default function BuyPage({
  params,
}: PageProps<"/[locale]/comprar/[slug]">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Confirm params={params} />
      </Suspense>
    </PageShell>
  );
}

async function Confirm({
  params,
}: {
  params: PageProps<"/[locale]/comprar/[slug]">["params"];
}) {
  const { slug } = await params;
  await requireUser(`/comprar/${slug}`);
  const a = await getArtifact(slug);
  if (!a) notFound();
  const state = await getBuyState(a.id, a.creatorUsername, a.priceCents);
  if (state === "free") redirect(`/a/${a.slug}`);
  const t = await getTranslations("checkout");
  const licenses = await getTranslations("licenses");

  return (
    <section className="mx-auto max-w-lg space-y-8">
      <header className="space-y-2">
        <p className="text-muted-foreground text-sm">
          <Link
            href={`/a/${a.slug}`}
            className="underline-offset-4 hover:underline"
          >
            {t("back")}
          </Link>
        </p>
        <h1 className="text-4xl font-semibold">{t("title")}</h1>
      </header>

      <div className="bg-card shadow-soft space-y-4 rounded-2xl border p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="font-medium">{a.title}</p>
            <p className="text-muted-foreground text-sm">
              {t("meta", {
                creator: a.creatorName,
                license: licenses(a.license),
              })}
            </p>
          </div>
          <PriceTag
            amountCents={a.priceCents}
            currency={a.currency}
            size="lg"
          />
        </div>
        <p className="text-muted-foreground text-sm">{t("vat")}</p>
      </div>

      {state === "buy" ? (
        <div className="space-y-6">
          <CheckoutForm artifactId={a.id} slug={a.slug} />
          <ul className="text-muted-foreground space-y-2 text-sm">
            <li>{t("stripe")}</li>
            <li>{t("refund")}</li>
          </ul>
        </div>
      ) : (
        <div className="space-y-4">
          <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
            {state === "owned"
              ? t("owned")
              : state === "owner"
                ? t("owner")
                : t("soon")}
          </p>
          <Button asChild variant="outline">
            <Link href={state === "owned" ? "/library" : `/a/${a.slug}`}>
              {state === "owned" ? t("goLibrary") : t("backPlain")}
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}
