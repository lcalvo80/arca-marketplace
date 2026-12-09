"use client";

import { CheckIcon, LifeBuoyIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { reportInstall, type InstallState } from "../actions";

/**
 * LIB-06: el comprador declara si la instalación funcionó. Es voluntario y no
 * toca su cuenta de Claude; puede cambiar la respuesta cuando quiera.
 */
export function InstallFeedback({
  artifactId,
  versionId,
  current,
}: {
  artifactId: string;
  versionId: string;
  current: "installed" | "needs_help" | null;
}) {
  const t = useTranslations("guide");
  const [state, action, pending] = useActionState<InstallState, FormData>(
    reportInstall,
    null,
  );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="artifactId" value={artifactId} />
      <input type="hidden" name="versionId" value={versionId} />
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          name="outcome"
          value="installed"
          variant={current === "installed" ? "default" : "outline"}
          aria-pressed={current === "installed"}
          disabled={pending}
        >
          <CheckIcon aria-hidden />
          {t("installed")}
        </Button>
        <Button
          type="submit"
          name="outcome"
          value="needs_help"
          variant={current === "needs_help" ? "default" : "outline"}
          aria-pressed={current === "needs_help"}
          disabled={pending}
        >
          <LifeBuoyIcon aria-hidden />
          {t("needsHelp")}
        </Button>
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {state?.error ??
          (current === "installed"
            ? t("thanksInstalled")
            : current === "needs_help"
              ? t("thanksHelp")
              : t("feedbackHint"))}
      </p>
    </form>
  );
}
