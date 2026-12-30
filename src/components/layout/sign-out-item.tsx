"use client";

import { LoaderCircleIcon, LogOutIcon } from "lucide-react";
import { useFormStatus } from "react-dom";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

/** «Cerrar sesión»: el menú sigue abierto y avisa hasta que se cierra la sesión. */
export function SignOutItem({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <DropdownMenuItem
      asChild
      disabled={pending}
      onSelect={(event) => event.preventDefault()}
    >
      <button
        type="submit"
        className="w-full"
        disabled={pending}
        aria-busy={pending || undefined}
      >
        {pending ? (
          <LoaderCircleIcon aria-hidden className="animate-spin" />
        ) : (
          <LogOutIcon strokeWidth={1.5} aria-hidden />
        )}{" "}
        {label}
      </button>
    </DropdownMenuItem>
  );
}
