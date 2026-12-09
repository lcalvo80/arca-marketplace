"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { CopyText } from "@/components/dashboard/copy-text";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CHANNELS,
  campaignSlug,
  creatorLink,
  isChannel,
  type Channel,
  type LinkTarget,
} from "@/lib/growth/creator-links";

const select =
  "border-input bg-background h-9 w-full rounded-md border px-3 text-sm shadow-xs";

export type BuilderTarget = {
  value: string;
  label: string;
  target: LinkTarget;
};

/**
 * Generador de enlaces con UTM (GTM-03): eliges qué compartir y dónde, y
 * sale un enlace distinto por canal para saber de dónde llegan las visitas.
 */
export function LinkBuilder({
  siteUrl,
  targets,
}: {
  siteUrl: string;
  targets: BuilderTarget[];
}) {
  const t = useTranslations("dashboardLinks");
  const id = useId();
  const [target, setTarget] = useState(targets[0]?.value ?? "");
  const [channel, setChannel] = useState<Channel>("x");
  const [campaign, setCampaign] = useState("");
  const chosen = targets.find((x) => x.value === target) ?? targets[0];
  if (!chosen) return null;
  const url = creatorLink({
    siteUrl,
    target: chosen.target,
    channel,
    campaign,
  });
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor={`${id}-target`}>{t("what")}</Label>
          <select
            id={`${id}-target`}
            className={select}
            value={chosen.value}
            onChange={(e) => setTarget(e.target.value)}
          >
            {targets.map((x) => (
              <option key={x.value} value={x.value}>
                {x.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-channel`}>{t("where")}</Label>
          <select
            id={`${id}-channel`}
            className={select}
            value={channel}
            onChange={(e) => {
              if (isChannel(e.target.value)) setChannel(e.target.value);
            }}
          >
            {CHANNELS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id === "web" || c.id === "community"
                  ? t(`channels.${c.id}`)
                  : c.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-campaign`}>{t("campaign")}</Label>
          <Input
            id={`${id}-campaign`}
            value={campaign}
            maxLength={60}
            placeholder={t("placeholder")}
            onChange={(e) => setCampaign(e.target.value)}
            aria-describedby={`${id}-campaign-hint`}
          />
          <p
            id={`${id}-campaign-hint`}
            className="text-muted-foreground text-xs"
          >
            {campaign && campaignSlug(campaign) !== campaign
              ? t("savedAs", { slug: campaignSlug(campaign) || "—" })
              : t("hint")}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <code
          className="bg-muted min-w-0 flex-1 rounded px-2 py-1.5 text-sm break-all"
          aria-live="polite"
        >
          {url}
        </code>
        <CopyText label={t("copyLabel")} text={url} />
      </div>
    </div>
  );
}
