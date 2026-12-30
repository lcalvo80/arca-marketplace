"use client";

import { useActionState } from "react";
import { reconcileNow } from "@/app/[locale]/admin/actions";
import { ActionMessage } from "@/components/admin/action-message";
import { Button } from "@/components/ui/button";

/** Lanza ahora la conciliación con Stripe, sin esperar a la diaria (PAY-05). */
export function ReconcileForm() {
  const [state, action, pending] = useActionState(reconcileNow, null);
  return (
    <form action={action} className="space-y-2">
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Conciliando…" : "Conciliar ahora"}
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}
