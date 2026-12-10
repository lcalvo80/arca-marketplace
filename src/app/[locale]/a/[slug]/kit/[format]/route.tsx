import { getArtifact } from "@/lib/catalog/queries";
import { formatPrice } from "@/lib/format";
import { isKitFormat } from "@/lib/growth/launch-kit";
import { brandImage } from "@/lib/og/brand-image";
import { clampText } from "@/lib/og/text";

// Imágenes del kit de lanzamiento de un artefacto publicado:
// /a/<slug>/kit/square | portrait | x. Con ?descargar=1 se descarga.
export async function GET(
  request: Request,
  ctx: RouteContext<"/[locale]/a/[slug]/kit/[format]">,
) {
  const { slug, format } = await ctx.params;
  if (!isKitFormat(format))
    return new Response("Formato no válido", { status: 404 });
  const artifact = await getArtifact(slug);
  if (!artifact) return new Response("No encontrado", { status: 404 });
  const price =
    artifact.priceCents === 0
      ? "Gratis"
      : formatPrice(artifact.priceCents, artifact.currency);
  const image = await brandImage({
    format,
    eyebrow: [artifact.categoryName, price].filter(Boolean).join(" · "),
    title: clampText(artifact.title, 60),
    subtitle: clampText(
      `${artifact.tagline} — por ${artifact.creatorName}`,
      110,
    ),
  });
  if (new URL(request.url).searchParams.get("descargar") === "1")
    image.headers.set(
      "Content-Disposition",
      `attachment; filename="glivik-${slug}-${format}.png"`,
    );
  return image;
}
