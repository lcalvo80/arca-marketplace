"use client";

import { MailCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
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

  // Lo último que se escribió: al volver al formulario no se pierde.
  const [email, setEmail] = useState("");
  const [dismissed, setDismissed] = useState<LoginFormState | null>(null);
  const [resentFrom, setResentFrom] = useState<LoginFormState | null>(null);

  if (state.status === "sent" && state !== dismissed) {
    const resent = resentFrom !== null && resentFrom !== state;
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="bg-muted flex items-start gap-3 rounded-2xl p-4 text-sm"
        >
          <MailCheckIcon
            className="text-link mt-0.5 size-5 shrink-0"
            strokeWidth={1.5}
            aria-hidden
          />
          <p className="min-w-0 break-words">
            {resent ? <>{t("resent")} </> : null}
            {t.rich("sent", {
              email: state.email,
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
        </div>
        <form
          action={action}
          onSubmit={() => setResentFrom(state)}
          className="flex flex-wrap justify-center gap-2"
        >
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="email" value={state.email} />
          <Button type="submit" variant="outline" disabled={pending}>
            {pending ? t("sending") : t("resend")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setResentFrom(null);
              setDismissed(state);
            }}
          >
            {t("changeEmail")}
          </Button>
        </form>
      </div>
    );
  }

  const error = state.status === "error" ? state.message : null;
  return (
    <form
      action={action}
      onSubmit={(e) =>
        setEmail(String(new FormData(e.currentTarget).get("email") ?? ""))
      }
      className="space-y-3"
      noValidate
    >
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
          defaultValue={email}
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
