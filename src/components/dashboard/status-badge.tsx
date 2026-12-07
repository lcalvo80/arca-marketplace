import { Badge } from "@/components/ui/badge";
import type { Database } from "@/lib/supabase/database.types";

type Status = Database["public"]["Enums"]["artifact_status"];

export const STATUS_LABELS: Record<Status, string> = {
  draft: "Borrador",
  pending_review: "En revisión",
  approved: "Publicado",
  rejected: "Rechazado",
  archived: "Archivado",
};

const VARIANT: Record<
  Status,
  "default" | "secondary" | "destructive" | "outline"
> = {
  draft: "outline",
  pending_review: "secondary",
  approved: "default",
  rejected: "destructive",
  archived: "outline",
};

export function StatusBadge({ status }: { status: Status }) {
  return <Badge variant={VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}
