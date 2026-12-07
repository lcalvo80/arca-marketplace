"use client";

import { MailCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { LoginFormState } from "@/lib/auth/schemas";
import { signInWithEmail } from "./actions";

const initialState: LoginFormState = { status: "idle" };

export function EmailLoginForm({ next }: { next: string }) {
  const t = useTranslations("login");
  const [state, action, pending] = useActionState(
    signInWithEmail,
    initialState,
  );

  if (state.status === "sent") {
    return (
      <div
        role="status"
        className="bg-muted flex items-start gap-3 rounded-2xl p-4 text-sm"
      >
        <MailCheckIcon
          className="text-link mt-0.5 size-5 shrink-0"
          strokeWidth={1.5}
          aria-hidden
        />
        <p>
          {t.rich("sent", {
            email: state.email,
            strong: (chunks) => <strong>{chunks}</strong>,
          })}
        </p>
      </div>
    );
  }

  const error = state.status === "error" ? state.message : null;
  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="next" value={next} />
      <div className="space-y-2">
        <Label htmlFor="email">{t("email")}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          placeholder={t("placeholder")}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "email-error" : undefined}
          className="h-11"
        />
        {error ? (
          <p id="email-error" className="text-destructive text-sm" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <Button
        type="submit"
        variant="signal"
        className="w-full"
        disabled={pending}
      >
        {pending ? t("sending") : t("submit")}
      </Button>
    </form>
  );
}
