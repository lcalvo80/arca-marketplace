"use client";

import { useActionState, useId } from "react";
import {
  requestAdjustment,
  type ActionResult,
} from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Proponer un ajuste del saldo de un creador (lo aprueba otra persona). */
export function AdjustmentForm() {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(requestAdjustment, null);
  const id = useId();
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor={`${id}-user`}>Creador (usuario)</Label>
        <Input id={`${id}-user`} name="username" required maxLength={40} />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-amount`}>
          Importe en euros (negativo si el creador debe a Glivik)
        </Label>
        <Input
          id={`${id}-amount`}
          name="amount"
          required
          inputMode="decimal"
          pattern="-?[0-9]+([.,][0-9]{1,2})?"
        />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor={`${id}-reason`}>Motivo (queda en la auditoría)</Label>
        <Input
          id={`${id}-reason`}
          name="reason"
          required
          minLength={10}
          maxLength={500}
        />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          Proponer ajuste
        </Button>
        <p
          aria-live="polite"
          className={
            state && !state.ok ? "text-destructive text-sm" : "text-sm"
          }
        >
          {state ? (state.ok ? state.message : state.error) : null}
        </p>
      </div>
    </form>
  );
}
