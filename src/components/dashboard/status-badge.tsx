import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { Database } from "@/lib/supabase/database.types";

type Status = Database["public"]["Enums"]["artifact_status"];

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
  const t = useTranslations("dashboard.status");
  return <Badge variant={VARIANT[status]}>{t(status)}</Badge>;
}
