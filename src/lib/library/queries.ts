import "server-only";
import { storageUrl } from "@/lib/catalog/storage";
import { createClient } from "@/lib/supabase/server";

export { hasNewVersion } from "./versions";

export type LibraryItem = {
  artifactId: string;
  slug: string;
  title: string;
  tagline: string | null;
  coverUrl?: string;
  license: "personal" | "commercial";
  claudeShareUrl: string | null;
  /** El creador lo retiró de la venta: quien lo tiene lo conserva. */
  archived: boolean;
  creatorName: string;
  grantedAt: string;
  orderId: string | null;
  currentVersion: string | null;
  currentVersionAt: string | null;
  fileSize: number | null;
  instructionsMd: string | null;
  changelogMd: string | null;
  lastDownloadedVersion: string | null;
  lastDownloadedAt: string | null;
};

/** Biblioteca de la persona con sesión. Lee cookies: úsalo dentro de <Suspense>. */
export async function getMyLibrary(): Promise<LibraryItem[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("my_library");
  if (error) throw new Error(`No se pudo leer la biblioteca: ${error.message}`);
  return data.map((r) => ({
    artifactId: r.artifact_id,
    slug: r.slug,
    title: r.title,
    tagline: r.tagline,
    coverUrl: storageUrl("artifact-media", r.cover_path),
    license: r.license,
    claudeShareUrl: r.claude_share_url,
    archived: r.status === "archived",
    creatorName: r.creator_name,
    grantedAt: r.granted_at,
    orderId: r.order_id,
    currentVersion: r.current_version,
    currentVersionAt: r.current_version_at,
    fileSize: r.file_size,
    instructionsMd: r.instructions_md,
    changelogMd: r.changelog_md,
    lastDownloadedVersion: r.last_downloaded_version,
    lastDownloadedAt: r.last_downloaded_at,
  }));
}
