"use client";

import { useTranslations } from "next-intl";
import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { appealReport } from "./actions";

export function AppealForm({ target }: { target: string }) {
  const t = useTranslations("appeal");
  const id = useId();
  const [state, action, pending] = useActionState(appealReport, null);
  if (state?.ok)
    return (
      <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
        {t("sent")}
      </p>
    );
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="target" value={target} />
      <div className="space-y-1">
        <Label htmlFor={`${id}-msg`}>{t("message")}</Label>
        <Textarea
          id={`${id}-msg`}
          name="message"
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {t("hint")}
        </p>
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {t("send")}
      </Button>
      {state && !state.ok ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
