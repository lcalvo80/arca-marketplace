import { localePath } from "@/lib/i18n/redirect";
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
import { formatPrice } from "@/lib/format";
import { getBuyState } from "@/lib/purchase/state";
import { createCheckoutQuote } from "@/lib/purchase/quote";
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
  const { slug, locale } = await params;
  const [user, a] = await Promise.all([
    requireUser(`/comprar/${slug}`),
    getArtifact(slug),
  ]);
  if (!a) notFound();
  const buyState = await getBuyState(a.id, a.creatorUsername, a.priceCents);
  if (buyState === "free") redirect((await localePath())(`/a/${a.slug}`));
  // Precio, versión y licencia los fija el servidor (ORD-02): lo que se muestra
  // es lo que se cobra durante 15 minutos.
  const quote =
    buyState === "buy" ? await createCheckoutQuote(user.id, a.id) : null;
  const state = buyState === "buy" && !quote ? "soon" : buyState;
  const t = await getTranslations("checkout");
  const licenses = await getTranslations("licenses");
  const amountCents = quote?.amountCents ?? a.priceCents;
  const currency = quote?.currency ?? a.currency;
  const total = formatPrice(
    amountCents,
    currency,
    toLocale(locale) === "en" ? "en-GB" : "es-ES",
  );
  const tested = a.compatibility.filter((c) => c.state === "tested");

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
                license: licenses(quote?.license ?? a.license),
              })}
            </p>
          </div>
          <PriceTag amountCents={amountCents} currency={currency} size="lg" />
        </div>
        {/* Resumen contractual antes de pagar (ORD-01). */}
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t pt-4 text-sm">
          <dt className="text-muted-foreground">{t("sumSeller")}</dt>
          <dd>
            {t.rich("sumSellerValue", {
              link: (chunks) => (
                <Link href="/legal/aviso-legal" className="text-link underline">
                  {chunks}
                </Link>
              ),
            })}
          </dd>
          <dt className="text-muted-foreground">{t("sumVersion")}</dt>
          <dd>{quote?.version ?? a.versions[0]?.version ?? "—"}</dd>
          <dt className="text-muted-foreground">{t("sumCompat")}</dt>
          <dd>
            {tested.length > 0
              ? tested.map((c) => `${c.client} · ${c.plan}`).join(", ")
              : t("sumCompatNone")}
          </dd>
          <dt className="text-muted-foreground">{t("sumTotal")}</dt>
          <dd className="font-medium">{t("sumTotalValue", { total })}</dd>
          <dt className="text-muted-foreground">{t("sumDelivery")}</dt>
          <dd>{t("sumDeliveryValue")}</dd>
          <dt className="text-muted-foreground">{t("sumGuarantee")}</dt>
          <dd>{t("refund")}</dd>
          <dt className="text-muted-foreground">{t("sumSupport")}</dt>
          <dd>{t("sumSupportValue")}</dd>
        </dl>
        <p className="text-muted-foreground text-sm">{t("vat")}</p>
      </div>

      {state === "buy" && quote ? (
        <div className="space-y-6">
          {quote.openOrderId ? (
            <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
              {t.rich("openOrder", {
                link: (chunks) => (
                  <Link
                    href={`/pedidos/${quote.openOrderId}`}
                    className="text-link underline"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          ) : null}
          <CheckoutForm
            artifactId={a.id}
            slug={a.slug}
            quoteId={quote.quoteId}
            total={total}
          />
          <ul className="text-muted-foreground space-y-2 text-sm">
            <li>{t("held")}</li>
            <li>{t("stripe")}</li>
          </ul>
        </div>
      ) : (
        <div className="space-y-4">
          <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
            {state === "owned"
              ? t("owned")
              : state === "owner"
                ? t("owner")
                : state === "paused"
                  ? t("paused")
                  : state === "invite"
                    ? t("invite")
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
