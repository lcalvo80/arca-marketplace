"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { answerWaitlistSurvey } from "@/app/_actions/waitlist";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  SURVEY_CATEGORIES,
  SURVEY_COMMENT_MAX,
  SURVEY_PRICES,
  type SurveyState,
  type WaitlistSource,
} from "@/lib/waitlist";

const initial: SurveyState = { status: "idle" };

/**
 * Encuesta corta y voluntaria que aparece al apuntarse a la lista de espera
 * (C27 · T28). Anónima: no envía el correo.
 */
export function WaitlistSurvey({
  role,
  source,
  tone = "dark",
}: {
  role: "buyer" | "creator" | "both";
  source: WaitlistSource;
  tone?: "dark" | "light";
}) {
  const t = useTranslations("waitlist.survey");
  const [state, action, pending] = useActionState(
    answerWaitlistSurvey,
    initial,
  );
  const [skipped, setSkipped] = useState(false);

  if (skipped) return null;
  if (state.status === "ok") {
    return (
      <p role="status" className="text-sm">
        {state.message}
      </p>
    );
  }

  const muted = tone === "dark" ? "opacity-80" : "text-muted-foreground";
  return (
    <form
      action={action}
      aria-labelledby="waitlist-survey-title"
      className="w-full max-w-xl space-y-5 rounded-2xl border border-current/20 p-5 text-left"
    >
      <div className="space-y-1">
        <h2 id="waitlist-survey-title" className="text-lg font-semibold">
          {t("title")}
        </h2>
        <p className={`text-sm ${muted}`}>{t("lead")}</p>
      </div>
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="source" value={source} />

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("categories")}</legend>
        <div className="grid gap-x-5 gap-y-1 text-sm sm:grid-cols-2">
          {SURVEY_CATEGORIES.map((value) => (
            <label
              key={value}
              className="inline-flex min-h-11 items-center gap-2"
            >
              <input
                type="checkbox"
                name="categories"
                value={value}
                className="accent-signal size-4"
              />
              {t(`category.${value}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("price")}</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {SURVEY_PRICES.map((value) => (
            <label
              key={value}
              className="inline-flex min-h-11 items-center gap-2"
            >
              <input
                type="radio"
                name="price"
                value={value}
                required
                className="accent-signal size-4"
              />
              {t(`priceBand.${value}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="waitlist-survey-comment" className="text-sm">
          {t("comment")}
        </Label>
        <Textarea
          id="waitlist-survey-comment"
          name="comment"
          maxLength={SURVEY_COMMENT_MAX}
          rows={3}
          placeholder={t("commentPlaceholder")}
          className="bg-background text-foreground"
        />
        <p className={`text-xs ${muted}`}>{t("anonymous")}</p>
      </div>

      {state.status === "error" ? (
        <p
          role="alert"
          className={`text-sm font-medium ${tone === "dark" ? "text-red-300" : "text-destructive"}`}
        >
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="signal" disabled={pending}>
          {pending ? t("sending") : t("submit")}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setSkipped(true)}>
          {t("skip")}
        </Button>
      </div>
    </form>
  );
}
