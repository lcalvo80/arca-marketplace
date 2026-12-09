"use client";

import { Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useTransition } from "react";
import { removeDemo, removeMedia } from "@/app/[locale]/dashboard/actions";
import { Button } from "@/components/ui/button";

export function RemoveMediaButton({
  artifactId,
  mediaId,
  label,
}: {
  artifactId: string;
  mediaId: string;
  label: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await removeMedia(artifactId, mediaId);
          router.refresh();
        })
      }
    >
      <Trash2Icon strokeWidth={1.5} aria-hidden />
      {label}
    </Button>
  );
}

export function RemoveDemoButton({ artifactId }: { artifactId: string }) {
  const t = useTranslations("dashboardForm");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await removeDemo(artifactId);
          router.refresh();
        })
      }
    >
      <Trash2Icon strokeWidth={1.5} aria-hidden />
      {t("removeDemo")}
    </Button>
  );
}
