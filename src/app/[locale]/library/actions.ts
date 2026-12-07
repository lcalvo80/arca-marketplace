"use server";

import { redirect } from "next/navigation";
import { isUuid } from "@/lib/creator/paths";
import { downloadErrorKey, downloadFilename } from "@/lib/library/download";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

/**
 * Descargar: la base de datos comprueba el acceso y el límite y registra la
 * descarga; después se firma una URL de 5 minutos para ese paquete.
 */
export async function downloadArtifact(formData: FormData): Promise<void> {
  const artifactId = String(formData.get("artifactId") ?? "");
  if (!isUuid(artifactId)) redirect("/library");
  const supabase = await createClient();
  if (!supabase) redirect("/login?error=config");
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect("/login?next=/library");
  if (!(await limitByUser(RATE_LIMITS.download, claims.claims.sub)))
    redirect("/library?error=limite");

  const { data, error } = await supabase
    .rpc("request_download", { target: artifactId })
    .single();
  if (error || !data)
    redirect(`/library?error=${downloadErrorKey(error?.code)}`);

  const { data: signed } = await supabase.storage
    .from("artifact-files")
    .createSignedUrl(data.file_path, 300, {
      download: downloadFilename(data.slug, data.version, data.file_path),
    });
  if (!signed?.signedUrl) redirect("/library?error=otro");
  redirect(signed.signedUrl);
}
