"use client";

import { useActionState } from "react";
import { setStaffMfa, type ActionResult } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";

/** Exigir la verificación en dos pasos al equipo interno (IAM-04). */
export function StaffMfaForm({ required }: { required: boolean }) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(setStaffMfa, null);
  return (
    <form action={action} className="space-y-3">
      <label className="flex items-center gap-2">
        <input type="checkbox" name="required" defaultChecked={required} />
        Exigir la verificación en dos pasos al equipo (admin, moderación,
        soporte y finanzas)
      </label>
      <Button type="submit" disabled={pending}>
        Guardar
      </Button>
      {state ? (
        state.ok ? (
          <p role="status" className="text-sm">
            {state.message}
          </p>
        ) : (
          <p role="alert" className="text-destructive text-sm">
            {state.error}
          </p>
        )
      ) : null}
    </form>
  );
}
