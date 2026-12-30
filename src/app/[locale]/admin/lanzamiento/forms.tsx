"use client";

import { useActionState } from "react";
import {
  invitePilot,
  removePilotInvite,
  setPilotOnly,
  setSalesPaused,
} from "@/app/[locale]/admin/actions";
import { ActionMessage } from "@/components/admin/action-message";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** GTM-05: detener o reanudar las ventas nuevas, con su motivo. */
export function SalesForm({ paused }: { paused: boolean }) {
  const [state, action, pending] = useActionState(setSalesPaused, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="paused" value={String(!paused)} />
      <div className="space-y-2">
        <Label htmlFor="sales-reason">Motivo</Label>
        <Textarea
          id="sales-reason"
          name="reason"
          required
          minLength={10}
          maxLength={500}
          rows={2}
          aria-describedby="sales-reason-help"
        />
        <p id="sales-reason-help" className="text-muted-foreground text-xs">
          Queda en la auditoría. Los compradores no lo ven.
        </p>
      </div>
      <Button
        type="submit"
        variant={paused ? "default" : "destructive"}
        disabled={pending}
      >
        {paused ? "Reanudar las ventas" : "Detener las ventas"}
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}

/** TST-05: solo personas invitadas, o abierto a todos. */
export function PilotForm({ enabled }: { enabled: boolean }) {
  const [state, action, pending] = useActionState(setPilotOnly, null);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="enabled" value={String(!enabled)} />
      <Button type="submit" variant="outline" disabled={pending}>
        {enabled ? "Abrir a todos" : "Limitar a personas invitadas"}
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}

export function InviteForm() {
  const [state, action, pending] = useActionState(invitePilot, null);
  return (
    <form action={action} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="pilot-emails">Correos</Label>
        <Textarea
          id="pilot-emails"
          name="emails"
          required
          rows={3}
          aria-describedby="pilot-emails-help"
        />
        <p id="pilot-emails-help" className="text-muted-foreground text-xs">
          Uno por línea o separados por comas. Es el correo con el que cada
          persona entra en Glivik.
        </p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="creators" />
        También pueden vender (hacerse creadores)
      </label>
      <Button type="submit" disabled={pending}>
        Invitar
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}

export function RemoveInviteForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(removePilotInvite, null);
  return (
    <form action={action}>
      <input type="hidden" name="target" value={email} />
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={pending}
        aria-label={`Retirar la invitación de ${email}`}
      >
        Retirar
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}
