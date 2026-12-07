"use client";

import { useRouter } from "@/i18n/navigation";
import { useState } from "react";
import { FieldError } from "@/components/dashboard/autosave-form";
import { FileUpload } from "@/components/dashboard/file-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { versionSchema } from "@/lib/creator/schemas";

export function VersionForm({
  artifactId,
  suggested,
  instructions,
}: {
  artifactId: string;
  suggested: string;
  instructions: string | null;
}) {
  const router = useRouter();
  const [version, setVersion] = useState(suggested);
  const [changelogMd, setChangelog] = useState("");
  const [instructionsMd, setInstructions] = useState(instructions ?? "");
  const parsed = versionSchema.safeParse({
    version,
    changelogMd,
    instructionsMd,
  });
  const errors: Record<string, string> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues)
      errors[String(issue.path[0])] ??= issue.message;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="version">Número de versión</Label>
        <Input
          id="version"
          value={version}
          onChange={(e) => setVersion(e.target.value)}
          className="max-w-40"
          aria-invalid={Boolean(errors.version)}
          aria-describedby="version-help version-error"
        />
        <p id="version-help" className="text-muted-foreground text-sm">
          Tiene que ser mayor que la última. Sugerimos {suggested}.
        </p>
        <FieldError id="version-error" message={errors.version} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="changelog">Qué cambia</Label>
        <Textarea
          id="changelog"
          value={changelogMd}
          onChange={(e) => setChangelog(e.target.value)}
          rows={4}
          aria-invalid={Boolean(changelogMd) && Boolean(errors.changelogMd)}
          aria-describedby="changelog-error"
        />
        <FieldError
          id="changelog-error"
          message={changelogMd ? errors.changelogMd : undefined}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="instructions">Instrucciones de uso (opcional)</Label>
        <Textarea
          id="instructions"
          value={instructionsMd}
          onChange={(e) => setInstructions(e.target.value)}
          rows={6}
          aria-describedby="instructions-error"
        />
        <FieldError id="instructions-error" message={errors.instructionsMd} />
      </div>
      <FileUpload
        artifactId={artifactId}
        purpose="package"
        label="Sube el paquete de la versión nueva"
        hint={
          parsed.success
            ? ".html, .jsx, .tsx o .zip · máximo 20 MB"
            : "Rellena antes la versión y qué cambia"
        }
        accept=".html,.htm,.jsx,.tsx,.zip"
        disabled={!parsed.success}
        version={
          parsed.success
            ? {
                version: parsed.data.version,
                changelogMd: parsed.data.changelogMd,
                instructionsMd: parsed.data.instructionsMd ?? undefined,
              }
            : undefined
        }
        onUploaded={() => router.push("/dashboard?version=1")}
      />
    </div>
  );
}
