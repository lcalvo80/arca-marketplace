"use client";

import { useActionState, useId } from "react";
import {
  setSuspension,
  updateUser,
  type ActionResult,
} from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function UserForm({
  target,
  feeBps,
  blocked,
}: {
  target: string;
  feeBps: number | null;
  blocked: boolean;
}) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(updateUser, null);
  const id = useId();
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="target" value={target} />
      {blocked ? <input type="hidden" name="blocked" value="on" /> : null}
      <div className="space-y-1">
        <Label htmlFor={`${id}-fee`} className="text-xs">
          Comisión propia (%)
        </Label>
        <Input
          id={`${id}-fee`}
          name="fee"
          inputMode="decimal"
          defaultValue={
            feeBps === null ? "" : String(feeBps / 100).replace(".", ",")
          }
          placeholder="La general"
          className="h-9 w-28"
        />
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        Guardar
      </Button>
      <span
        aria-live="polite"
        className={
          state && !state.ok
            ? "text-destructive text-sm"
            : "text-muted-foreground text-sm"
        }
      >
        {state ? (state.ok ? state.message : state.error) : null}
      </span>
    </form>
  );
}

function Status({ state }: { state: ActionResult | null }) {
  return (
    <span
      aria-live="polite"
      className={
        state && !state.ok
          ? "text-destructive text-sm"
          : "text-muted-foreground text-sm"
      }
    >
      {state ? (state.ok ? state.message : state.error) : null}
    </span>
  );
}

/**
 * IAM-06: suspender exige un motivo, que ve la persona afectada; reactivar lo
 * borra. Todo queda en la auditoría. Sus compradores conservan sus compras.
 */
export function SuspensionForm({
  target,
  reason,
}: {
  target: string;
  /** null = cuenta activa. */
  reason: string | null | undefined;
}) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(setSuspension, null);
  const id = useId();
  const suspended = reason !== undefined && reason !== null;
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="target" value={target} />
      <input type="hidden" name="suspended" value={suspended ? "" : "on"} />
      {suspended ? (
        <p className="text-sm">
          Motivo de la suspensión: {reason || "sin motivo registrado"}
        </p>
      ) : (
        <div className="max-w-xl space-y-1">
          <Label htmlFor={`${id}-reason`} className="text-xs">
            Motivo de la suspensión (lo verá la persona)
          </Label>
          <Textarea
            id={`${id}-reason`}
            name="reason"
            rows={2}
            minLength={10}
            maxLength={1000}
            required
          />
        </div>
      )}
      <div className="flex items-center gap-3">
        <Button
          type="submit"
          size="sm"
          variant={suspended ? "outline" : "destructive"}
          disabled={pending}
        >
          {suspended ? "Reactivar la cuenta" : "Suspender la cuenta"}
        </Button>
        <Status state={state} />
      </div>
    </form>
  );
}
