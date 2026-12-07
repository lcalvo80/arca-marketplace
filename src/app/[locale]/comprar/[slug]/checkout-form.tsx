"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useActionState } from "react";
import { startCheckout, type CheckoutState } from "@/app/_actions/purchase";
import { Button } from "@/components/ui/button";

export function CheckoutForm({
  artifactId,
  slug,
}: {
  artifactId: string;
  slug: string;
}) {
  // Texto exigido para contenido digital (UE): se guarda la aceptación con fecha.
  const t = useTranslations("checkout");
  const [state, action, pending] = useActionState<CheckoutState, FormData>(
    startCheckout,
    null,
  );
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="artifactId" value={artifactId} />
      <input type="hidden" name="slug" value={slug} />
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
        {pending ? t("opening") : t("pay")}
      </Button>
    </form>
  );
}
