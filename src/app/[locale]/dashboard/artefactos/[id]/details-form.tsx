"use client";

import { saveDetails } from "@/app/[locale]/dashboard/actions";
import { AutosaveForm, FieldError } from "@/components/dashboard/autosave-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PLACEHOLDER_TITLE } from "@/lib/creator/schemas";

type Props = {
  artifactId: string;
  autosave: boolean;
  categories: { id: number; name: string }[];
  hasPendingVersion: boolean;
  initial: {
    title: string;
    tagline: string | null;
    descriptionMd: string | null;
    categoryId: number | null;
    tags: string[];
    requirementsMd: string | null;
    claudeShareUrl: string | null;
    instructionsMd: string | null;
  };
};

const selectClass =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3";

export function DetailsForm({
  artifactId,
  autosave,
  categories,
  hasPendingVersion,
  initial,
}: Props) {
  const err = (e: Record<string, string>, k: string) =>
    e[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {};
  return (
    <AutosaveForm
      save={(v) => saveDetails(artifactId, v)}
      autosave={autosave}
      submitLabel={autosave ? "Guardar ahora" : "Guardar y enviar a revisión"}
      warning="Al guardar, el artefacto deja de verse en el catálogo hasta que lo aprobemos de nuevo."
      className="space-y-6"
    >
      {(e) => (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="title">Título</Label>
            <Input
              id="title"
              name="title"
              required
              maxLength={80}
              defaultValue={
                initial.title === PLACEHOLDER_TITLE ? "" : initial.title
              }
              placeholder="Panel de ventas"
              {...err(e, "title")}
            />
            <FieldError id="title-error" message={e.title} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tagline">Frase corta</Label>
            <Input
              id="tagline"
              name="tagline"
              maxLength={140}
              defaultValue={initial.tagline ?? ""}
              placeholder="Sube un CSV y obtén gráficos de ventas al momento."
              {...err(e, "tagline")}
            />
            <FieldError id="tagline-error" message={e.tagline} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="descriptionMd">Descripción</Label>
            <Textarea
              id="descriptionMd"
              name="descriptionMd"
              rows={8}
              maxLength={20000}
              defaultValue={initial.descriptionMd ?? ""}
              aria-describedby="descriptionMd-hint"
              placeholder="Qué hace, para quién es y qué incluye."
            />
            <p
              id="descriptionMd-hint"
              className="text-muted-foreground text-xs"
            >
              Admite Markdown: **negrita**, listas y enlaces.
            </p>
            <FieldError id="descriptionMd-error" message={e.descriptionMd} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="categoryId">Categoría</Label>
              <select
                id="categoryId"
                name="categoryId"
                defaultValue={initial.categoryId ?? ""}
                className={selectClass}
              >
                <option value="">Elige una</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tags">Etiquetas</Label>
              <Input
                id="tags"
                name="tags"
                defaultValue={initial.tags.join(", ")}
                placeholder="ventas, csv, gráficos"
                aria-describedby="tags-hint"
              />
              <p id="tags-hint" className="text-muted-foreground text-xs">
                Separadas por comas. Como mucho 10.
              </p>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="requirementsMd">Requisitos</Label>
            <Textarea
              id="requirementsMd"
              name="requirementsMd"
              rows={3}
              maxLength={5000}
              defaultValue={initial.requirementsMd ?? ""}
              placeholder="Por ejemplo: requiere el plan Pro de Claude."
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="claudeShareUrl">
              Enlace al artefacto publicado en Claude (opcional)
            </Label>
            <Input
              id="claudeShareUrl"
              name="claudeShareUrl"
              type="url"
              inputMode="url"
              defaultValue={initial.claudeShareUrl ?? ""}
              placeholder="https://…"
              {...err(e, "claudeShareUrl")}
            />
            <FieldError id="claudeShareUrl-error" message={e.claudeShareUrl} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="instructionsMd">
              Instrucciones de uso y personalización
            </Label>
            <Textarea
              id="instructionsMd"
              name="instructionsMd"
              rows={6}
              maxLength={20000}
              disabled={!hasPendingVersion}
              defaultValue={initial.instructionsMd ?? ""}
              aria-describedby="instructionsMd-hint"
              placeholder="Cómo abrirlo, el prompt que usaste y cómo adaptarlo."
            />
            <p
              id="instructionsMd-hint"
              className="text-muted-foreground text-xs"
            >
              {hasPendingVersion
                ? "Las recibe quien lo compre, junto con el paquete."
                : "Se guardan con el paquete: sube primero el archivo en el paso «Archivos»."}
            </p>
          </div>
        </>
      )}
    </AutosaveForm>
  );
}
