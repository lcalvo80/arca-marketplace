import { brandImage } from "@/lib/og/brand-image";
import { socialFormats } from "@/lib/og/social-formats";
import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = {
  width: socialFormats.og.width,
  height: socialFormats.og.height,
};
export const contentType = "image/png";

export default function Image() {
  return brandImage({ format: "og" });
}
