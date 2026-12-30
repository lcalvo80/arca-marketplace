"use client";

import { LoaderCircleIcon } from "lucide-react";
import { useEffect, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { Button } from "./button";

/**
 * Botón de envío para formularios con una acción de servidor: al pulsarlo se
 * desactiva y muestra que está trabajando hasta que llega la respuesta. Si el
 * formulario tiene varios botones con nombre, el aviso sale solo en el pulsado.
 */
export function SubmitButton({
  children,
  className,
  disabled,
  ...props
}: Omit<ComponentProps<typeof Button>, "type" | "asChild">) {
  const { pending, data } = useFormStatus();
  const busy =
    pending && (!props.name || data?.get(props.name) === String(props.value));

  // Al volver atrás desde otra web (Stripe, Google), el navegador puede
  // restaurar la página tal como quedó, con el botón aún ocupado.
  useEffect(() => {
    if (!pending) return;
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [pending]);

  return (
    <Button
      {...props}
      type="submit"
      disabled={disabled || pending}
      aria-busy={busy || undefined}
      className={cn(busy && "[&>svg:not([data-spinner])]:hidden", className)}
    >
      {busy ? (
        <LoaderCircleIcon data-spinner aria-hidden className="animate-spin" />
      ) : null}
      {children}
    </Button>
  );
}
