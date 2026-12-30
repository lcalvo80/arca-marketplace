"use server";

import { createHash } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { actionTexts } from "@/lib/i18n/action-errors";
import { localePath } from "@/lib/i18n/redirect";
import { isUuid } from "@/lib/creator/paths";
import { downloadErrorKey, downloadFilename } from "@/lib/library/download";
import { reportError } from "@/lib/observability/report";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

const VERSION = /^\d+\.\d+\.\d+$/;

/**
 * Descargar: la base de datos comprueba el acceso, la licencia y el límite y
 * registra la descarga; después se firma una URL de 5 minutos para ese
 * paquete. Sin versión, la más reciente que incluye la licencia (LIB-04).
 * Devuelve la URL firmada; si algo falla, vuelve a la página con el motivo.
 */
export async function requestDownload(formData: FormData): Promise<string> {
  const to = await localePath();
  const artifactId = String(formData.get("artifactId") ?? "");
  if (!isUuid(artifactId)) redirect(to("/library"));
  const wanted = String(formData.get("version") ?? "");
  const back =
    formData.get("from") === "guide" ? `/library/${artifactId}` : "/library";
  const supabase = await createClient();
  if (!supabase) redirect(to("/login?error=config"));
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect(to(`/login?next=${back}`));
  if (!(await limitByUser(RATE_LIMITS.download, claims.claims.sub)))
    redirect(to(`${back}?error=limite`));

  const { data, error } = await supabase
    .rpc("request_download", {
      target: artifactId,
      wanted: VERSION.test(wanted) ? wanted : undefined,
    })
    .single();
  if (error || !data)
    redirect(to(`${back}?error=${downloadErrorKey(error?.code)}`));

  // B-01: se entrega exactamente lo que se aprobó. Si el archivo guardado no
  // coincide con la huella registrada, no sale y se avisa al equipo.
  const { data: file } = await supabase.storage
    .from("artifact-files")
    .download(data.file_path);
  if (!file) redirect(to(`${back}?error=otro`));
  const hash = createHash("sha256")
    .update(new Uint8Array(await file.arrayBuffer()))
    .digest("hex");
  if (hash !== data.sha256) {
    await reportError(
      new Error("El paquete guardado no coincide con la versión aprobada"),
      "package-integrity",
      { artifact_id: artifactId, version: data.version },
    );
    redirect(to(`${back}?error=integridad`));
  }

  const { data: signed } = await supabase.storage
    .from("artifact-files")
    .createSignedUrl(data.file_path, 300, {
      download: downloadFilename(data.slug, data.version, data.file_path),
    });
  if (!signed?.signedUrl) redirect(to(`${back}?error=otro`));
  return signed.signedUrl;
}

/** Descargar sin JavaScript: el formulario lleva directamente al archivo. */
export async function downloadArtifact(formData: FormData): Promise<void> {
  redirect(await requestDownload(formData));
}

export type InstallState = { ok: boolean; error?: string } | null;

/**
 * «Instalado correctamente» / «Necesito ayuda» (LIB-06): lo declara el
 * comprador, una vez por versión. No se lee nada de su cuenta de Claude.
 */
export async function reportInstall(
  _prev: InstallState,
  formData: FormData,
): Promise<InstallState> {
  const { t } = await actionTexts();
  const artifactId = String(formData.get("artifactId") ?? "");
  const versionId = String(formData.get("versionId") ?? "");
  const outcome = formData.get("outcome");
  if (
    !isUuid(artifactId) ||
    !isUuid(versionId) ||
    (outcome !== "installed" && outcome !== "needs_help")
  )
    return { ok: false, error: t("invalid") };
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: t("unavailable") };
  const { error } = await supabase.rpc("report_install", {
    target: versionId,
    outcome,
  });
  if (error)
    return {
      ok: false,
      error: error.code === "42501" ? t("installFirst") : t("installFailed"),
    };
  refresh();
  return { ok: true };
}
