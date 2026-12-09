"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DETAILS_MAX,
  REFUND_REASONS,
  type RefundReason,
} from "@/lib/purchase/refunds";
import { requestRefund } from "./actions";

/** Situación del derecho de desistimiento, calculada en el servidor. */
export type Withdrawal = "ok" | "waived" | "late";

export function RefundRequestForm({
  orderId,
  withdrawal,
}: {
  orderId: string;
  withdrawal: Withdrawal;
}) {
  const t = useTranslations("refunds");
  const locale = useLocale();
  const id = useId();
  const [reason, setReason] = useState<RefundReason>("not_conforming");
  const [state, action, pending] = useActionState(requestRefund, null);
  const note =
    reason === "withdrawal"
      ? withdrawal === "ok"
        ? t("withdrawalOk")
        : withdrawal === "waived"
          ? t("withdrawalWaived")
          : t("withdrawalLate")
      : null;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="orderId" value={orderId} />
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("reason")}</legend>
        {REFUND_REASONS.map((r) => (
          <label key={r} className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="radio"
              name="reason"
              value={r}
              checked={reason === r}
              onChange={() => setReason(r)}
            />
            {t(`reasons.${r}`)}
          </label>
        ))}
      </fieldset>
      {note ? (
        <p role="note" className="bg-muted rounded-xl border p-4 text-sm">
          {note}
        </p>
      ) : null}
      <div className="space-y-1">
        <Label htmlFor={`${id}-details`}>{t("details")}</Label>
        <Textarea
          id={`${id}-details`}
          name="details"
          required
          minLength={10}
          maxLength={DETAILS_MAX}
          rows={6}
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {t("detailsHint")}
        </p>
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {t("send")}
      </Button>
      {state ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
