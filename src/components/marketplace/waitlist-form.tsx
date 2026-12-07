"use client";

import { useActionState } from "react";
import { joinWaitlist } from "@/app/_actions/waitlist";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { WaitlistState } from "@/lib/waitlist";

const initial: WaitlistState = { status: "idle" };

export function WaitlistForm() {
  const [state, action, pending] = useActionState(joinWaitlist, initial);

  if (state.status === "ok") {
    return (
      <p role="status" className="text-lg font-medium">
        {state.message}
      </p>
    );
  }

  return (
    <form
      action={action}
      className="flex w-full max-w-xl flex-col gap-3"
      noValidate
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="waitlist-email" className="sr-only">
            Tu email
          </Label>
          <Input
            id="waitlist-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="tu@email.com"
            required
            aria-invalid={state.status === "error" || undefined}
            aria-describedby={
              state.status === "error" ? "waitlist-error" : undefined
            }
            className="bg-background text-foreground h-11"
          />
        </div>
        <Button type="submit" variant="signal" disabled={pending}>
          {pending ? "Enviando…" : "Avisadme"}
        </Button>
      </div>
      <fieldset className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <legend className="sr-only">Me interesa</legend>
        {(
          [
            ["buyer", "Comprar"],
            ["creator", "Vender"],
            ["both", "Las dos cosas"],
          ] as const
        ).map(([value, label]) => (
          <label
            key={value}
            className="inline-flex min-h-11 items-center gap-2"
          >
            <input
              type="radio"
              name="role"
              value={value}
              defaultChecked={value === "both"}
              className="accent-signal size-4"
            />
            {label}
          </label>
        ))}
      </fieldset>
      {state.status === "error" ? (
        <p
          id="waitlist-error"
          role="alert"
          className="text-sm font-medium text-red-300"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
