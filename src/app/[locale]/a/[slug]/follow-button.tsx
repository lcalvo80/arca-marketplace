"use client";

import { BellIcon, BellOffIcon, HeartIcon } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Botón de favorito o de avisos: cambia al pulsarlo, sin esperar al servidor.
 * Cuando llega la respuesta manda lo guardado, así que si falla vuelve solo a
 * como estaba. Va dentro del formulario con la acción de servidor.
 */
export function FollowButton({
  kind,
  on,
  labelOn,
  labelOff,
}: {
  kind: "favorite" | "alert";
  /** Estado guardado. */
  on: boolean;
  labelOn: string;
  labelOff: string;
}) {
  const { pending } = useFormStatus();
  const shown = pending ? !on : on;
  return (
    <Button
      type="submit"
      variant="outline"
      aria-pressed={shown}
      aria-busy={pending || undefined}
      onClick={(event) => {
        // Un segundo clic antes de la respuesta repetiría el mismo envío.
        if (pending) event.preventDefault();
      }}
    >
      {kind === "favorite" ? (
        <HeartIcon
          aria-hidden
          className={cn(shown && "fill-destructive text-destructive")}
        />
      ) : shown ? (
        <BellOffIcon aria-hidden />
      ) : (
        <BellIcon aria-hidden />
      )}
      {shown ? labelOn : labelOff}
    </Button>
  );
}
