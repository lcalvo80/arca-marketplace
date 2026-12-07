import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { CreatorSummary } from "@/lib/catalog/queries";

export function initials(name: string): string {
  const words = name.match(/\p{L}[\p{L}\p{M}'-]*/gu) ?? [];
  return (
    words
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "?"
  );
}

export function CreatorCard({ creator }: { creator: CreatorSummary }) {
  const t = useTranslations("common");
  return (
    <Link
      href={`/c/${creator.username}`}
      className="bg-card shadow-soft hover:shadow-lift ease-out-soft flex items-center gap-4 rounded-2xl border p-4 transition duration-300"
    >
      <Avatar size="lg">
        {creator.avatarUrl ? (
          <AvatarImage src={creator.avatarUrl} alt="" />
        ) : null}
        <AvatarFallback>{initials(creator.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate font-semibold">{creator.name}</p>
        <p className="text-muted-foreground truncate text-sm">
          @{creator.username}
          {creator.artifactCount > 0
            ? ` · ${t("artifactCount", { count: creator.artifactCount })}`
            : null}
        </p>
      </div>
      {creator.isFounding ? (
        <Badge variant="outline">{t("founding")}</Badge>
      ) : null}
    </Link>
  );
}
