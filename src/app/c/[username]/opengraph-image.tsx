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
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const creator = await getCreator(username);
  if (!creator) return brandImage({ format: "og" });
  const count = creator.artifacts.length;
  return brandImage({
    format: "og",
    eyebrow: `@${creator.username}${creator.isFounding ? " · Fundador" : ""}`,
    title: clampText(creator.name, 40),
    subtitle: clampText(
      creator.bio ||
        `${count} ${count === 1 ? "artefacto" : "artefactos"} de IA en ${siteConfig.name}.`,
      110,
    ),
  });
}
