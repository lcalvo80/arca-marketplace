import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ArtifactDetail } from "@/lib/catalog/queries";

/**
 * Datos que la V2.0 pide ver antes de comprar (CAT-04): versión vigente y su
 * fecha, licencia, entrega, soporte y política de devoluciones.
 */
export function ProductFacts({ artifact }: { artifact: ArtifactDetail }) {
  const t = useTranslations("artifact.facts");
  const licenses = useTranslations("licenses");
  const format = useFormatter();
  const current = artifact.versions[0];
  const rows: { label: string; value: React.ReactNode }[] = [
    {
      label: t("version"),
      value: current
        ? t("versionValue", {
            version: current.version,
            date: format.dateTime(new Date(current.createdAt), {
              dateStyle: "medium",
            }),
          })
        : t("noVersion"),
    },
    { label: t("license"), value: licenses(artifact.license) },
    { label: t("delivery"), value: t("deliveryValue") },
    {
      label: t("support"),
      value: (
        <Link
          href={`/c/${artifact.creatorUsername}`}
          className="text-link underline-offset-4 hover:underline"
        >
          {t("supportValue", { name: artifact.creatorName })}
        </Link>
      ),
    },
    {
      label: t("refunds"),
      value: (
        <Link
          href="/legal/reembolsos"
          className="text-link underline-offset-4 hover:underline"
        >
          {t("refundsValue")}
        </Link>
      ),
    },
  ];
  return (
    <section
      aria-labelledby="ficha-title"
      className="bg-card space-y-3 rounded-2xl border p-5"
    >
      <h2 id="ficha-title" className="font-semibold">
        {t("title")}
      </h2>
      <dl className="space-y-2 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd className="text-right">{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
