"use client";

import { Share2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { shareUrl } from "@/lib/share";

/** Comparte con el menú nativo del móvil o, si no existe, copia el enlace. */
export function ShareButton({
  title,
  campaign,
}: {
  title: string;
  campaign: string;
}) {
  const t = useTranslations("common");
  async function share() {
    const url = shareUrl(window.location.href.split("?")[0], campaign);
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // El usuario canceló: no hacemos nada.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("linkCopied"));
    } catch {
      toast.error(t("linkCopyFailed"));
    }
  }

  return (
    <Button variant="outline" onClick={share}>
      <Share2Icon strokeWidth={1.5} aria-hidden />
      {t("share")}
    </Button>
  );
}
