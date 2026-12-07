import { siteConfig } from "@/config/site";
import { loginPath } from "@/lib/auth/access";
import { isUuid } from "@/lib/creator/paths";
import { licenseFilename, licensePdf } from "@/lib/library/license-pdf";
import { createClient } from "@/lib/supabase/server";

/** Certificado de licencia en PDF de un artefacto de la biblioteca. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/[locale]/library/licencia/[id]">,
) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  if (!supabase)
    return new Response("Servicio no configurado", { status: 503 });
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return Response.redirect(
      new URL(loginPath(`/library/licencia/${id}`), request.url),
      303,
    );
  }
  if (!isUuid(id)) return new Response("No encontrado", { status: 404 });

  const { data } = await supabase
    .rpc("my_license", { target: id })
    .maybeSingle();
  if (!data) return new Response("No encontrado", { status: 404 });

  const pdf = await licensePdf({
    buyerName: data.buyer_name,
    buyerEmail: data.buyer_email,
    title: data.title,
    slug: data.slug,
    creatorName: data.creator_name,
    license: data.license,
    grantedAt: data.granted_at,
    orderId: data.order_id,
    siteUrl: siteConfig.url,
  });
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${licenseFilename(data.slug)}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
