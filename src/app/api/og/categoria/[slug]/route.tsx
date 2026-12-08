import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { getCategories } from "@/lib/catalog/queries";
import { categoryLabel } from "@/lib/i18n/category";
import { toLocale } from "@/lib/i18n/locale";
import { brandImage } from "@/lib/og/brand-image";
import { clampText } from "@/lib/og/text";

/**
 * Imagen para compartir una categoría (1200×630). `?lang=en` la da en inglés.
 * La enlaza la página de cada categoría (/categories/<slug>).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const locale = toLocale(new URL(request.url).searchParams.get("lang") ?? "");
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) return brandImage({ format: "og" });
  const t = await getTranslations({ locale, namespace: "explore" });
  const name = categoryLabel(categories, locale, slug, category.name) ?? slug;
  return brandImage({
    format: "og",
    eyebrow: t("ogCategoryEyebrow"),
    title: clampText(name, 40),
    subtitle: t("ogCategorySubtitle", { site: siteConfig.name }),
  });
}
