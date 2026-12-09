"use client";

import { useActionState, useId } from "react";
import { grantStaff, type ActionResult } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const select =
  "border-input bg-background h-9 rounded-md border px-3 text-sm shadow-xs";

/** Alta interna controlada (IAM-04): la concede el admin a otra cuenta. */
export function GrantStaffForm() {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(grantStaff, null);
  const id = useId();
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <Label htmlFor={`${id}-target`}>Usuario o correo</Label>
        <Input id={`${id}-target`} name="target" required className="w-64" />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-role`}>Rol</Label>
        <select id={`${id}-role`} name="role" className={select} required>
          <option value="moderator">Moderación</option>
          <option value="support">Soporte</option>
          <option value="finance">Finanzas</option>
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-expires`}>Caduca (opcional)</Label>
        <Input id={`${id}-expires`} name="expires" type="date" />
      </div>
      <Button type="submit" disabled={pending}>
        Conceder
      </Button>
      {state ? (
        state.ok ? (
          <p role="status" className="w-full text-sm">
            {state.message}
          </p>
        ) : (
          <p role="alert" className="text-destructive w-full text-sm">
            {state.error}
          </p>
        )
      ) : null}
    </form>
  );
}
