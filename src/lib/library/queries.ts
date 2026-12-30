import "server-only";
import type {
  CompatibilityEntry,
  CompatibilityState,
} from "@/lib/catalog/queries";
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
  /** Versión que le toca: la más reciente que incluye su licencia. */
  versionId: string | null;
  sha256: string | null;
  /** Hay una versión más nueva que su licencia no incluye (D04). */
  newerNotIncluded: boolean;
  /** Descargó una versión que después se retiró (LIB-05). */
  withdrawn: { version: string; reason: string | null } | null;
};

export type VersionAccess = "ok" | "unavailable" | "not_included";

export type LibraryVersion = {
  id: string;
  version: string;
  releasedAt: string;
  isCurrent: boolean;
  withdrawn: boolean;
  access: VersionAccess;
  fileSize: number;
  sha256: string;
  changelogMd: string | null;
  instructionsMd: string | null;
  promptMd: string | null;
  testsMd: string | null;
  downloaded: boolean;
  installResult: "installed" | "needs_help" | null;
};

const ACCESS = new Set<string>(["ok", "unavailable", "not_included"]);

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
    versionId: r.version_id,
    sha256: r.sha256,
    newerNotIncluded: r.newer_not_included,
    withdrawn: r.withdrawn_version
      ? { version: r.withdrawn_version, reason: r.withdrawn_reason }
      : null,
  }));
}

/**
 * Un artefacto de la biblioteca con sus versiones (LIB-03, LIB-04). Null si
 * no está en la biblioteca de la persona con sesión.
 */
export async function getLibraryEntry(
  artifactId: string,
): Promise<{ item: LibraryItem; versions: LibraryVersion[] } | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const [library, { data, error }] = await Promise.all([
    getMyLibrary(),
    supabase.rpc("my_library_item", { target: artifactId }),
  ]);
  const item = library.find((i) => i.artifactId === artifactId);
  if (!item) return null;
  if (error) throw new Error(`No se pudo leer la versión: ${error.message}`);
  const versions = data.map((r): LibraryVersion => ({
    id: r.version_id,
    version: r.version,
    releasedAt: r.released_at,
    isCurrent: r.is_current,
    withdrawn: r.review_status === "withdrawn",
    access: ACCESS.has(r.access) ? (r.access as VersionAccess) : "unavailable",
    fileSize: r.file_size,
    sha256: r.sha256,
    changelogMd: r.changelog_md,
    instructionsMd: r.instructions_md,
    promptMd: r.prompt_md,
    testsMd: r.tests_md,
    downloaded: r.downloaded,
    installResult:
      r.install_result === "installed" || r.install_result === "needs_help"
        ? r.install_result
        : null,
  }));
  return { item, versions };
}

/** Combinaciones probadas de una versión concreta (POR-02), para la guía. */
export async function getVersionCompatibility(
  versionId: string,
): Promise<CompatibilityEntry[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("version_compatibility", {
    target: versionId,
  });
  return (data ?? []).map((c) => ({
    client: c.client,
    plan: c.plan,
    importMode: c.import_mode,
    state: c.state as CompatibilityState,
    testedAt: c.tested_at,
    notes: c.notes,
  }));
}

export type InstallStat = {
  version: string;
  downloaders: number;
  installed: number;
  needsHelp: number;
  /** Compradores que descargaron y no han respondido. */
  unknown: number;
};

/** Instalaciones declaradas por versión (LIB-06), para el creador y el admin. */
export async function getInstallStats(
  artifactId: string,
): Promise<InstallStat[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("install_stats", {
    target: artifactId,
  });
  if (error) return [];
  return data.map((r) => ({
    version: r.version,
    downloaders: Number(r.downloaders),
    installed: Number(r.installed),
    needsHelp: Number(r.needs_help),
    unknown: Math.max(
      0,
      Number(r.downloaders) - Number(r.installed) - Number(r.needs_help),
    ),
  }));
}
