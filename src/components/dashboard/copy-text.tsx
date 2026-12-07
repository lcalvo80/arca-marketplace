"use client";

import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyText({ label, text }: { label: string; text: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label}: copiado`);
    } catch {
      toast.error("No se pudo copiar. Selecciona el texto y cópialo a mano.");
    }
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={copy}>
      <CopyIcon aria-hidden /> Copiar
    </Button>
  );
}
