import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { getArtifact } from "@/lib/catalog/queries";
import { formatPrice } from "@/lib/format";
import { categoryLabel } from "@/lib/i18n/category";
import { intlLocale, toLocale } from "@/lib/i18n/locale";
import { brandImage } from "@/lib/og/brand-image";
import { socialFormats } from "@/lib/og/social-formats";
import { clampText } from "@/lib/og/text";

export const alt = `Artefacto de IA en ${siteConfig.name}`;
export const size = {
  width: socialFormats.og.width,
  height: socialFormats.og.height,
};
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale = toLocale(raw);
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "artifact",
  });
  const common = await getTranslations({
    locale: toLocale(locale),
    namespace: "common",
  });
  const categories = await getTranslations({
    locale: toLocale(locale),
    namespace: "categories",
  });
  const artifact = await getArtifact(slug);
  if (!artifact) return brandImage({ format: "og" });
  const price = formatPrice(
    artifact.priceCents,
    artifact.currency,
    intlLocale(locale),
    common("free"),
  );
  const category = categoryLabel(
    categories,
    artifact.categorySlug,
    artifact.categoryName,
  );
  return brandImage({
    format: "og",
    eyebrow: [category, price].filter(Boolean).join(" · "),
    title: clampText(artifact.title, 60),
    subtitle: clampText(
      t("ogSubtitle", {
        tagline: artifact.tagline,
        creator: artifact.creatorName,
      }),
      110,
    ),
  });
}
