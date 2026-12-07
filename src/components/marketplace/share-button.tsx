"use client";

import { Share2Icon } from "lucide-react";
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
      toast.success("Enlace copiado");
    } catch {
      toast.error("No se pudo copiar el enlace");
    }
  }

  return (
    <Button variant="outline" onClick={share}>
      <Share2Icon strokeWidth={1.5} aria-hidden />
      Compartir
    </Button>
  );
}
