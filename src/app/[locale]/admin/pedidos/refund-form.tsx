"use client";

import { useActionState, useId, useState } from "react";
import { refundOrder, type ActionResult } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Botón de reembolso: primero se abre, se escribe el motivo y se confirma. */
export function RefundForm({
  target,
  amount,
}: {
  target: string;
  amount: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(refundOrder, null);
  const id = useId();
  if (state?.ok)
    return (
      <p role="status" className="text-muted-foreground text-sm">
        {state.message}
      </p>
    );
  if (!open)
    return (
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Reembolsar…
      </Button>
    );
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="target" value={target} />
      <div className="min-w-64 flex-1 space-y-1">
        <Label htmlFor={`${id}-reason`} className="text-xs">
          Motivo (queda en la auditoría)
        </Label>
        <Input
          id={`${id}-reason`}
          name="reason"
          required
          minLength={5}
          maxLength={500}
          className="h-9"
          autoFocus
        />
      </div>
      <Button type="submit" size="sm" variant="destructive" disabled={pending}>
        Reembolsar {amount}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => setOpen(false)}
      >
        Cancelar
      </Button>
      <p aria-live="polite" className="text-destructive w-full text-sm">
        {state && !state.ok ? state.error : null}
      </p>
    </form>
  );
}
