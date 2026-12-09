"use client";

import { useTranslations } from "next-intl";
import { useActionState, useId } from "react";
import {
  submitReport,
  type ReportState,
} from "@/app/[locale]/denunciar/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import {
  DETAILS_MAX,
  DETAILS_MIN,
  EVIDENCE_MAX,
  REPORT_REASONS,
} from "@/lib/moderation/reports";

const select =
  "border-input bg-background h-9 w-full rounded-md border px-3 text-sm shadow-xs";

/** Formulario de denuncia (MOD-05). Sin sesión pide un correo para el acuse. */
export function ReportForm({
  artifactId,
  signedIn,
}: {
  artifactId: string;
  signedIn: boolean;
}) {
  const t = useTranslations("report");
  const id = useId();
  const [state, action, pending] = useActionState<ReportState | null, FormData>(
    submitReport,
    null,
  );
  if (state?.ok)
    return (
      <div role="status" className="space-y-2 rounded-2xl border p-6">
        <p className="font-medium">
          {state.number
            ? t("done", { number: state.number })
            : t("doneNoNumber")}
        </p>
        <p className="text-muted-foreground text-sm">{t("doneNext")}</p>
      </div>
    );
  return (
    <form action={action} className="max-w-xl space-y-4">
      <input type="hidden" name="artifactId" value={artifactId} />
      <div className="space-y-1">
        <Label htmlFor={`${id}-reason`}>{t("reason")}</Label>
        <select
          id={`${id}-reason`}
          name="reason"
          defaultValue=""
          className={select}
          required
        >
          <option value="" disabled>
            {t("reasonPlaceholder")}
          </option>
          {REPORT_REASONS.map((r) => (
            <option key={r} value={r}>
              {t(`reasons.${r}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-details`}>{t("details")}</Label>
        <Textarea
          id={`${id}-details`}
          name="details"
          required
          minLength={DETAILS_MIN}
          maxLength={DETAILS_MAX}
          rows={6}
          aria-describedby={`${id}-details-hint`}
        />
        <p id={`${id}-details-hint`} className="text-muted-foreground text-xs">
          {t("detailsHint")}
        </p>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-evidence`}>{t("evidence")}</Label>
        <Input
          id={`${id}-evidence`}
          name="evidence"
          type="url"
          inputMode="url"
          placeholder="https://"
          maxLength={EVIDENCE_MAX}
          aria-describedby={`${id}-evidence-hint`}
        />
        <p id={`${id}-evidence-hint`} className="text-muted-foreground text-xs">
          {t("evidenceHint")}
        </p>
      </div>
      {signedIn ? null : (
        <div className="space-y-1">
          <Label htmlFor={`${id}-email`}>{t("email")}</Label>
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-describedby={`${id}-email-hint`}
          />
          <p id={`${id}-email-hint`} className="text-muted-foreground text-xs">
            {t("emailHint")}
          </p>
        </div>
      )}
      {/* Campo trampa: las personas no lo ven; los bots lo rellenan. */}
      <div aria-hidden className="hidden">
        <label>
          Web
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="text-muted-foreground text-sm">
        {t.rich("privacy", {
          policy: (chunks) => (
            <Link
              href="/legal/contenido-prohibido"
              className="text-link underline-offset-4 hover:underline"
            >
              {chunks}
            </Link>
          ),
        })}
      </p>
      <Button type="submit" disabled={pending}>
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
