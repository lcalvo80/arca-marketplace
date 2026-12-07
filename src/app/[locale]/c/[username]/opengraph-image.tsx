import { toLocale } from "@/lib/i18n/locale";
import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { getCreator } from "@/lib/catalog/queries";
import { brandImage } from "@/lib/og/brand-image";
import { socialFormats } from "@/lib/og/social-formats";
import { clampText } from "@/lib/og/text";

export const alt = `Perfil de creador en ${siteConfig.name}`;
export const size = {
  width: socialFormats.og.width,
  height: socialFormats.og.height,
};
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}) {
  const { locale, username } = await params;
  const t = await getTranslations({
    locale: toLocale(locale),
    namespace: "creator",
  });
  const common = await getTranslations({
    locale: toLocale(locale),
    namespace: "common",
  });
  const creator = await getCreator(username);
  if (!creator) return brandImage({ format: "og" });
  const count = creator.artifacts.length;
  return brandImage({
    format: "og",
    eyebrow: `@${creator.username}${creator.isFounding ? ` · ${common("founding")}` : ""}`,
    title: clampText(creator.name, 40),
    subtitle: clampText(
      creator.bio || t("ogSubtitle", { count, site: siteConfig.name }),
      110,
    ),
  });
}
