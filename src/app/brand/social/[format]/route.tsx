import { brandImage } from "@/lib/og/brand-image";
import { isSocialFormat } from "@/lib/og/social-formats";

// Plantillas de redes exportables a PNG: /brand/social/square, /brand/social/story…
// Parámetros opcionales: ?title=…&subtitle=…&eyebrow=…
export async function GET(
  request: Request,
  ctx: RouteContext<"/brand/social/[format]">,
) {
  const { format } = await ctx.params;
  if (!isSocialFormat(format)) {
    return new Response("Formato no válido", { status: 404 });
  }
  const { searchParams } = new URL(request.url);
  const text = (key: string, max: number) =>
    searchParams.get(key)?.slice(0, max) || undefined;
  return brandImage({
    format,
    title: text("title", 90),
    subtitle: text("subtitle", 140),
    eyebrow: text("eyebrow", 30),
  });
}
