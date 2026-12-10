"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { startCheckout, type CheckoutState } from "@/app/_actions/purchase";
import { Button } from "@/components/ui/button";

export function CheckoutForm({
  artifactId,
  slug,
  quoteId,
  total,
}: {
  artifactId: string;
  slug: string;
  quoteId: string;
  /** Importe ya formateado: el botón dice exactamente lo que se paga (ORD-01). */
  total: string;
}) {
  // Texto exigido para contenido digital (UE): se guarda la aceptación con fecha.
  const t = useTranslations("checkout");
  const [state, action, pending] = useActionState<CheckoutState, FormData>(
    startCheckout,
    null,
  );
  const router = useRouter();
  const requote = state?.requote === true;
  // Precio caducado o cambiado: se pide una cotización nueva y se muestra.
  useEffect(() => {
    if (requote) router.refresh();
  }, [requote, state, router]);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="artifactId" value={artifactId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="quoteId" value={quoteId} />
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          name="waiver"
          required
          className="accent-primary mt-1 size-4"
        />
        <span className="text-sm font-medium">{t("waiver")}</span>
      </label>
      {state?.error ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}
      <p className="text-muted-foreground text-xs">
        {t.rich("accept", {
          terms: (chunks) => (
            <Link href="/legal/terminos" className="text-link underline">
              {chunks}
            </Link>
          ),
          refunds: (chunks) => (
            <Link href="/legal/reembolsos" className="text-link underline">
              {chunks}
            </Link>
          ),
        })}
      </p>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? t("opening") : t("pay", { total })}
      </Button>
    </form>
  );
}
