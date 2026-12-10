"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { creatorErrorText } from "@/lib/creator/error-text";
import { submitForReview } from "@/app/[locale]/dashboard/actions";
import { Button } from "@/components/ui/button";

export function SubmitPanel({
  artifactId,
  missing,
}: {
  artifactId: string;
  missing: string[];
}) {
  const t = useTranslations("dashboardForm");
  const te = useTranslations("creatorErrors");
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<string[]>([]);
  const list = errors.length ? errors : missing;
  return (
    <div className="space-y-4">
      {list.length > 0 ? (
        <div role={errors.length ? "alert" : undefined} className="space-y-2">
          <p className="font-medium">{t("missingTitle")}</p>
          <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
            {list.map((m) => (
              <li key={m}>{creatorErrorText(te, m)}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">{t("ready")}</p>
      )}
      <Button
        type="button"
        variant="signal"
        size="lg"
        disabled={pending || missing.length > 0}
        onClick={() =>
          start(async () => {
            const result = await submitForReview(artifactId);
            if (result && !result.ok) setErrors(result.missing);
          })
        }
      >
        {pending ? t("sending") : t("submit")}
      </Button>
    </div>
  );
}
