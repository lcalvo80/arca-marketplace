"use client";

import { MailCheckIcon } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { LoginFormState } from "@/lib/auth/schemas";
import { signInWithEmail } from "./actions";

const initialState: LoginFormState = { status: "idle" };

export function EmailLoginForm({ next }: { next: string }) {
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
          Te hemos enviado un enlace a <strong>{state.email}</strong>. Ábrelo
          desde este dispositivo para entrar. Si no llega en un par de minutos,
          mira en spam.
        </p>
      </div>
    );
  }

  const error = state.status === "error" ? state.message : null;
  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="next" value={next} />
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          placeholder="tu@email.com"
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
        {pending ? "Enviando…" : "Enviarme un enlace para entrar"}
      </Button>
    </form>
  );
}
