"use client";

import { DownloadIcon, LoaderCircleIcon } from "lucide-react";
import { useTransition, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { downloadArtifact, requestDownload } from "./actions";

/**
 * Botón de descarga. Pide la URL firmada y la abre: la página sigue donde está
 * y el botón queda libre al empezar la descarga (con una redirección directa
 * a un archivo, el navegador no avisa de que ha terminado).
 */
export function DownloadForm({
  artifactId,
  version,
  from,
  label,
  variant,
}: {
  artifactId: string;
  version?: string;
  from?: "guide";
  label: string;
  variant?: ComponentProps<typeof Button>["variant"];
}) {
  const [pending, startTransition] = useTransition();
  return (
    <form
      action={downloadArtifact}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          window.location.assign(await requestDownload(data));
        });
      }}
    >
      <input type="hidden" name="artifactId" value={artifactId} />
      {version ? <input type="hidden" name="version" value={version} /> : null}
      {from ? <input type="hidden" name="from" value={from} /> : null}
      <Button
        type="submit"
        variant={variant}
        disabled={pending}
        aria-busy={pending || undefined}
      >
        {pending ? (
          <LoaderCircleIcon aria-hidden className="animate-spin" />
        ) : (
          <DownloadIcon aria-hidden />
        )}
        {label}
      </Button>
    </form>
  );
}
