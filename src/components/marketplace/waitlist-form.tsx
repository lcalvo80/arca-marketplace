"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import { joinWaitlist } from "@/app/_actions/waitlist";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WaitlistSurvey } from "@/components/marketplace/waitlist-survey";
import type { Attribution } from "@/lib/attribution";
import { EVENTS } from "@/lib/observability/events";
import { track } from "@/lib/observability/track";
import type { WaitlistSource, WaitlistState } from "@/lib/waitlist";

const initial: WaitlistState = { status: "idle" };

export function WaitlistForm({
  source = "home",
  attribution = {},
  defaultRole = "both",
  tone = "dark",
}: {
  source?: WaitlistSource;
  attribution?: Attribution;
  defaultRole?: "buyer" | "creator" | "both";
  /** Fondo sobre el que va: cambia el color del error para que se lea. */
  tone?: "dark" | "light";
} = {}) {
  const t = useTranslations("waitlist.form");
  const [state, action, pending] = useActionState(joinWaitlist, initial);
  useEffect(() => {
    if (state.status === "ok") track(EVENTS.waitlistJoined, { source });
  }, [state.status, source]);

  if (state.status === "ok") {
    return (
      <div className="flex w-full max-w-xl flex-col gap-4">
        <p role="status" className="text-lg font-medium">
          {state.message}
        </p>
        <WaitlistSurvey role={state.role} source={source} tone={tone} />
      </div>
    );
  }

  return (
    <form
      action={action}
      className="flex w-full max-w-xl flex-col gap-3"
      noValidate
    >
      <input type="hidden" name="source" value={source} />
      {Object.entries(attribution).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="waitlist-email" className="sr-only">
            {t("email")}
          </Label>
          <Input
            id="waitlist-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder={t("placeholder")}
            required
            aria-invalid={state.status === "error" || undefined}
            aria-describedby={
              state.status === "error" ? "waitlist-error" : undefined
            }
            className="bg-background text-foreground h-11"
          />
        </div>
        <Button type="submit" variant="signal" disabled={pending}>
          {pending ? t("sending") : t("submit")}
        </Button>
      </div>
      <fieldset className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <legend className="sr-only">{t("interest")}</legend>
        {(["buyer", "creator", "both"] as const).map((value) => (
          <label
            key={value}
            className="inline-flex min-h-11 items-center gap-2"
          >
            <input
              type="radio"
              name="role"
              value={value}
              defaultChecked={value === defaultRole}
              className="accent-signal size-4"
            />
            {t(value)}
          </label>
        ))}
      </fieldset>
      {state.status === "error" ? (
        <p
          id="waitlist-error"
          role="alert"
          className={`text-sm font-medium ${tone === "dark" ? "text-red-300" : "text-destructive"}`}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
