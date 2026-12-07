import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <PageShell>
      <h1 className="sr-only">{t("heading")}</h1>
      <EmptyState
        title={t("title")}
        description={t("description")}
        action={
          <Button asChild>
            <Link href="/explore">{t("cta")}</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
