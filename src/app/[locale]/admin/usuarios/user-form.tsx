"use client";

import { useActionState, useId } from "react";
import { updateUser, type ActionResult } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UserForm({
  target,
  feeBps,
  blocked,
  canBlock,
}: {
  target: string;
  feeBps: number | null;
  blocked: boolean;
  canBlock: boolean;
}) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(updateUser, null);
  const id = useId();
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="target" value={target} />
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
      {canBlock ? (
        <div className="flex h-9 items-center gap-2">
          <input
            id={`${id}-blocked`}
            type="checkbox"
            name="blocked"
            defaultChecked={blocked}
            className="size-4"
          />
          <Label htmlFor={`${id}-blocked`} className="font-normal">
            Bloqueado
          </Label>
        </div>
      ) : null}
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
