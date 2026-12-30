"use client";

import { useTranslations } from "next-intl";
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
  const t = useTranslations("dashboardDetails");
  const err = (e: Record<string, string>, k: string) =>
    e[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {};
  return (
    <AutosaveForm
      save={(v) => saveDetails(artifactId, v)}
      autosave={autosave}
      submitLabel={autosave ? t("saveNow") : t("saveAndSubmit")}
      warning={t("warning")}
      className="space-y-6"
    >
      {(e) => (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="title">{t("title")}</Label>
            <Input
              id="title"
              name="title"
              required
              maxLength={80}
              defaultValue={
                initial.title === PLACEHOLDER_TITLE ? "" : initial.title
              }
              placeholder={t("titlePh")}
              {...err(e, "title")}
            />
            <FieldError id="title-error" message={e.title} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tagline">{t("tagline")}</Label>
            <Input
              id="tagline"
              name="tagline"
              maxLength={140}
              defaultValue={initial.tagline ?? ""}
              placeholder={t("taglinePh")}
              {...err(e, "tagline")}
            />
            <FieldError id="tagline-error" message={e.tagline} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="descriptionMd">{t("description")}</Label>
            <Textarea
              id="descriptionMd"
              name="descriptionMd"
              rows={8}
              maxLength={20000}
              defaultValue={initial.descriptionMd ?? ""}
              aria-describedby="descriptionMd-hint"
              placeholder={t("descriptionPh")}
            />
            <p
              id="descriptionMd-hint"
              className="text-muted-foreground text-xs"
            >
              {t("descriptionHint")}
            </p>
            <FieldError id="descriptionMd-error" message={e.descriptionMd} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="categoryId">{t("category")}</Label>
              <select
                id="categoryId"
                name="categoryId"
                defaultValue={initial.categoryId ?? ""}
                className={selectClass}
              >
                <option value="">{t("categoryPick")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tags">{t("tags")}</Label>
              <Input
                id="tags"
                name="tags"
                defaultValue={initial.tags.join(", ")}
                placeholder={t("tagsPh")}
                aria-describedby="tags-hint"
              />
              <p id="tags-hint" className="text-muted-foreground text-xs">
                {t("tagsHint")}
              </p>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="requirementsMd">{t("requirements")}</Label>
            <Textarea
              id="requirementsMd"
              name="requirementsMd"
              rows={3}
              maxLength={5000}
              defaultValue={initial.requirementsMd ?? ""}
              placeholder={t("requirementsPh")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="claudeShareUrl">{t("share")}</Label>
            <Input
              id="claudeShareUrl"
              name="claudeShareUrl"
              type="url"
              inputMode="url"
              defaultValue={initial.claudeShareUrl ?? ""}
              placeholder="https://…"
              {...err(e, "claudeShareUrl")}
            />
            <p className="text-muted-foreground text-sm">{t("shareHint")}</p>
            <FieldError id="claudeShareUrl-error" message={e.claudeShareUrl} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="instructionsMd">{t("instructions")}</Label>
            <Textarea
              id="instructionsMd"
              name="instructionsMd"
              rows={6}
              maxLength={20000}
              disabled={!hasPendingVersion}
              defaultValue={initial.instructionsMd ?? ""}
              aria-describedby="instructionsMd-hint"
              placeholder={t("instructionsPh")}
            />
            <p
              id="instructionsMd-hint"
              className="text-muted-foreground text-xs"
            >
              {hasPendingVersion
                ? t("instructionsHint")
                : t("instructionsLocked")}
            </p>
          </div>
        </>
      )}
    </AutosaveForm>
  );
}
