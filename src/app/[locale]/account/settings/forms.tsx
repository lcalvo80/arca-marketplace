"use client";

import { useTranslations } from "next-intl";
import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  changeEmail,
  closeAccount,
  saveEmailPrefs,
  saveProfile,
  type AccountState,
} from "./actions";

function Result({ state }: { state: AccountState | null }) {
  if (!state) return null;
  return state.ok ? (
    <p role="status" className="text-sm">
      {state.message}
    </p>
  ) : (
    <p role="alert" className="text-destructive text-sm">
      {state.error}
    </p>
  );
}

const select =
  "border-input bg-background h-9 rounded-md border px-3 text-sm shadow-xs";

export function ProfileForm({
  displayName,
  country,
  locale,
}: {
  displayName: string;
  country: string;
  locale: string;
}) {
  const t = useTranslations("account");
  const [state, action, pending] = useActionState(saveProfile, null);
  const id = useId();
  return (
    <form action={action} className="max-w-md space-y-4">
      <div className="space-y-1">
        <Label htmlFor={`${id}-name`}>{t("displayName")}</Label>
        <Input
          id={`${id}-name`}
          name="displayName"
          maxLength={80}
          defaultValue={displayName}
          autoComplete="name"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-country`}>{t("country")}</Label>
        <Input
          id={`${id}-country`}
          name="country"
          maxLength={2}
          defaultValue={country}
          placeholder="ES"
          autoComplete="country"
          className="w-24 uppercase"
        />
        <p className="text-muted-foreground text-xs">{t("countryHint")}</p>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-locale`}>{t("language")}</Label>
        <select
          id={`${id}-locale`}
          name="locale"
          defaultValue={locale}
          className={select}
        >
          <option value="es">Español</option>
          <option value="en">English</option>
        </select>
      </div>
      <Button type="submit" disabled={pending}>
        {t("save")}
      </Button>
      <Result state={state} />
    </form>
  );
}

export function EmailForm({ recent }: { recent: boolean }) {
  const t = useTranslations("account");
  const [state, action, pending] = useActionState(changeEmail, null);
  const id = useId();
  return (
    <form action={action} className="max-w-md space-y-3">
      <div className="space-y-1">
        <Label htmlFor={`${id}-email`}>{t("newEmail")}</Label>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          disabled={!recent}
        />
      </div>
      <Button type="submit" variant="outline" disabled={pending || !recent}>
        {t("changeEmail")}
      </Button>
      <Result state={state} />
    </form>
  );
}

export function EmailPrefsForm({
  isCreator,
  weeklySummary,
  productUpdates,
  marketing,
}: {
  isCreator: boolean;
  weeklySummary: boolean;
  productUpdates: boolean;
  marketing: boolean;
}) {
  const t = useTranslations("account");
  const [state, action, pending] = useActionState(saveEmailPrefs, null);
  const id = useId();
  const box = (name: string, checked: boolean, label: string, hint: string) => (
    <div className="flex items-start gap-3">
      <input
        id={`${id}-${name}`}
        name={name}
        type="checkbox"
        defaultChecked={checked}
        className="mt-1 size-4"
      />
      <Label htmlFor={`${id}-${name}`} className="block font-normal">
        {label}
        <span className="text-muted-foreground block text-sm">{hint}</span>
      </Label>
    </div>
  );
  return (
    <form action={action} className="space-y-4">
      {box(
        "productUpdates",
        productUpdates,
        t("prefUpdates"),
        t("prefUpdatesHint"),
      )}
      {isCreator ? (
        <>
          <input type="hidden" name="weeklySummaryShown" value="1" />
          {box(
            "weeklySummary",
            weeklySummary,
            t("prefWeekly"),
            t("prefWeeklyHint"),
          )}
        </>
      ) : null}
      {box("marketing", marketing, t("prefMarketing"), t("prefMarketingHint"))}
      <p className="text-muted-foreground text-sm">{t("prefTransactional")}</p>
      <Button type="submit" disabled={pending}>
        {t("save")}
      </Button>
      <Result state={state} />
    </form>
  );
}

export function CloseAccountForm({
  recent,
  word,
}: {
  recent: boolean;
  word: string;
}) {
  const t = useTranslations("account");
  const [state, action, pending] = useActionState(closeAccount, null);
  const id = useId();
  return (
    <form action={action} className="max-w-md space-y-3">
      <div className="space-y-1">
        <Label htmlFor={`${id}-confirm`}>{t("closeConfirm", { word })}</Label>
        <Input
          id={`${id}-confirm`}
          name="confirm"
          required
          autoComplete="off"
          disabled={!recent}
        />
      </div>
      <Button type="submit" variant="destructive" disabled={pending || !recent}>
        {t("closeButton")}
      </Button>
      <Result state={state} />
    </form>
  );
}
