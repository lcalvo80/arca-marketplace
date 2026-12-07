"use client";

import { useRouter } from "@/i18n/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import type { SaveResult } from "@/app/[locale]/dashboard/actions";
import { Button } from "@/components/ui/button";

type Props = {
  /** Guarda los valores del formulario. */
  save: (values: Record<string, string>) => Promise<SaveResult>;
  /** Con autoguardado, se guarda solo 1 s después del último cambio. */
  autosave: boolean;
  submitLabel: string;
  /** Aviso antes de guardar sin autoguardado (p. ej. «vuelve a revisión»). */
  warning?: string;
  children: (errors: Record<string, string>) => ReactNode;
  className?: string;
};

function values(form: HTMLFormElement): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of new FormData(form))
    if (typeof v === "string") out[k] = v;
  return out;
}

export function AutosaveForm({
  save,
  autosave,
  submitLabel,
  warning,
  children,
  className,
}: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<string>("");
  const [pending, startTransition] = useTransition();

  function run() {
    const form = formRef.current;
    if (!form) return;
    setStatus("Guardando…");
    startTransition(async () => {
      const result = await save(values(form));
      if (result.ok) {
        setErrors({});
        setStatus(
          `Guardado a las ${new Date(result.savedAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`,
        );
        router.refresh();
      } else {
        setErrors(result.fieldErrors ?? {});
        setStatus(result.error ?? "Revisa los campos marcados.");
      }
    });
  }

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <form
      ref={formRef}
      className={className}
      onChange={() => {
        if (!autosave) return;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(run, 1000);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (timer.current) clearTimeout(timer.current);
        run();
      }}
    >
      {children(errors)}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
        <p aria-live="polite" className="text-muted-foreground text-sm">
          {status || (autosave ? "Los cambios se guardan solos." : warning)}
        </p>
      </div>
    </form>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-destructive text-sm">
      {message}
    </p>
  );
}
