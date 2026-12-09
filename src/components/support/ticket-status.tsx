import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import type { TicketStatus } from "@/lib/support/tickets";

const VARIANT: Record<TicketStatus, "default" | "secondary" | "outline"> = {
  open: "default",
  assigned: "default",
  waiting: "secondary",
  resolved: "outline",
  closed: "outline",
};

export async function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const t = await getTranslations("support");
  return <Badge variant={VARIANT[status]}>{t(`statuses.${status}`)}</Badge>;
}
