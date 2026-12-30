import "server-only";
import { reportError } from "@/lib/observability/report";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { MAX_STORED_FINDINGS } from "@/lib/upload/rejections";
import { processUpload, type ScanDeps, type UploadJob } from "./process";
import { scanPackage } from "./run";

export const QUARANTINE_BUCKET = "package-quarantine";
const FINAL_BUCKET = "artifact-files";

function must<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

function scanDeps(db: AdminClient): ScanDeps {
  const remove = async (bucket: string, paths: string[]) => {
    // Si falla, lo recoge la limpieza (cuarentena) o queda sin uso (final).
    const { error } = await db.storage.from(bucket).remove(paths);
    if (error) console.error("[analisis]", bucket, error.message);
  };
  return {
    claim: async (id) =>
      must(
        await db.rpc("claim_package_upload", id ? { upload: id } : {}),
      ) as UploadJob | null,
    download: async (path) => {
      const blob = must(
        await db.storage.from(QUARANTINE_BUCKET).download(path),
      );
      if (!blob) throw new Error("El archivo no está en cuarentena");
      return new Uint8Array(await blob.arrayBuffer());
    },
    scan: scanPackage,
    storeFinal: async (path, zip) => {
      must(
        await db.storage
          .from(FINAL_BUCKET)
          .upload(path, zip, { contentType: "application/zip", upsert: true }),
      );
    },
    removeFinal: (paths) => remove(FINAL_BUCKET, paths),
    removeQuarantine: (paths) => remove(QUARANTINE_BUCKET, paths),
    complete: async (job, r) =>
      must(
        await db.rpc("complete_package_upload", {
          upload: job.id,
          attempt: job.attempt,
          version: r.version,
          file_path: r.filePath,
          file_size: r.fileSize,
          package_sha256: r.sha256,
          manifest: r.manifest as unknown as Json,
          prompt_md: r.docs.prompt,
          tests_md: r.docs.tests,
          findings: r.findings.slice(0, MAX_STORED_FINDINGS) as Json,
        }),
      ),
    reject: async (job, stage, findings, sha256, size) => {
      must(
        await db.rpc("reject_package_upload", {
          upload: job.id,
          attempt: job.attempt,
          stage,
          findings: findings.slice(0, MAX_STORED_FINDINGS) as Json,
          actual_sha256: sha256,
          actual_size: size,
        }),
      );
    },
    retry: async (job, error) =>
      must(
        await db.rpc("retry_package_upload", {
          upload: job.id,
          attempt: job.attempt,
          error,
        }),
      ),
    report: async (error, status) => {
      await reportError(error, "package-scan", { status });
    },
  };
}

/** Analiza una subida concreta. Nunca lanza: corre después de responder. */
export async function runScan(uploadId: string): Promise<void> {
  try {
    const db = createAdminClient();
    if (db) await processUpload(scanDeps(db), uploadId);
  } catch (error) {
    // El trabajo sigue en la cola (o bloqueado 4 minutos) y se retoma después.
    await reportError(error, "package-scan");
  }
}

/** Tarea programada: retoma lo pendiente y borra restos de la cuarentena. */
export async function sweepUploads(
  deadline: number,
): Promise<{ processed: number; purged: number } | null> {
  const db = createAdminClient();
  if (!db) return null;
  const deps = scanDeps(db);
  let processed = 0;
  while (Date.now() < deadline) {
    if ((await processUpload(deps)) === "none") break;
    processed++;
  }
  const old = must(await db.rpc("package_uploads_to_purge")) ?? [];
  if (old.length) {
    must(
      await db.storage.from(QUARANTINE_BUCKET).remove(old.map((u) => u.path)),
    );
    must(await db.rpc("package_uploads_purged", { ids: old.map((u) => u.id) }));
  }
  return { processed, purged: old.length };
}
