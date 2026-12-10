"use client";

import { CopyIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyText({ label, text }: { label: string; text: string }) {
  const t = useTranslations("dashboard.copy");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("done", { label }));
    } catch {
      toast.error(t("failed"));
    }
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={copy}>
      <CopyIcon aria-hidden /> {t("button")}
    </Button>
  );
}
