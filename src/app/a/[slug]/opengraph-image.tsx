import { siteConfig } from "@/config/site";
import { getArtifact } from "@/lib/catalog/queries";
import { formatPrice } from "@/lib/format";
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
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const artifact = await getArtifact(slug);
  if (!artifact) return brandImage({ format: "og" });
  const price = formatPrice(artifact.priceCents, artifact.currency);
  return brandImage({
    format: "og",
    eyebrow: [artifact.categoryName, price].filter(Boolean).join(" · "),
    title: clampText(artifact.title, 60),
    subtitle: clampText(
      `${artifact.tagline} — por ${artifact.creatorName}`,
      110,
    ),
  });
}
