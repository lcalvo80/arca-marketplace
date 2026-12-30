import { createHash } from "node:crypto";
import { uploadPath } from "@/lib/creator/paths";
import { nextVersion } from "@/lib/creator/schemas";
import type { Manifest } from "@/lib/package/manifest";
import type { Finding } from "@/lib/upload/findings";
import type { RejectionStage } from "@/lib/upload/rejections";
import type { ScanInput, ScanResult } from "./analyze";

/** Trabajo que entrega `claim_package_upload`. */
export type UploadJob = {
  id: string;
  /** Número de intento: solo el último puede escribir el resultado. */
  attempt: number;
  artifact_id: string;
  creator_id: string;
  file_name: string;
  file_size: number;
  sha256: string;
  path: string;
  new_version: string | null;
  license: "personal" | "commercial";
  used_versions: string[];
};

export type ScanDeps = {
  /** Toma un trabajo (el indicado o el más antiguo). null: no hay o no toca. */
  claim(id: string | null): Promise<UploadJob | null>;
  download(path: string): Promise<Uint8Array>;
  scan(input: ScanInput, bytes: Uint8Array): Promise<ScanResult>;
  storeFinal(path: string, zip: Uint8Array): Promise<void>;
  removeFinal(paths: string[]): Promise<void>;
  removeQuarantine(paths: string[]): Promise<void>;
  /** Paquetes que sustituye, o null si este intento ya no vale. */
  complete(
    job: UploadJob,
    result: {
      version: string;
      filePath: string;
      fileSize: number;
      sha256: string;
      manifest: Manifest;
      docs: { prompt: string; tests: string };
      findings: Finding[];
    },
  ): Promise<string[] | null>;
  reject(
    job: UploadJob,
    stage: RejectionStage,
    findings: Finding[],
    sha256: string,
    size: number,
  ): Promise<void>;
  retry(job: UploadJob, error: string): Promise<string | null>;
  report(error: unknown, status: string): Promise<void>;
};

const sha256 = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");

/**
 * Procesa un trabajo. Un fallo de cualquier paso devuelve el paquete a la cola;
 * ningún fallo termina en una versión creada (MOD-02).
 */
export async function processUpload(
  deps: ScanDeps,
  id: string | null = null,
): Promise<"none" | "scanned" | "rejected" | "retry"> {
  const job = await deps.claim(id);
  if (!job) return "none";
  let stored: string | null = null;
  try {
    const version = job.new_version ?? nextVersion(job.used_versions);
    const bytes = await deps.download(job.path);
    const result = await deps.scan(
      {
        fileName: job.file_name,
        sha256: job.sha256,
        productId: job.artifact_id,
        version,
        license: job.license,
      },
      bytes,
    );
    if (!result.ok) {
      await deps.reject(
        job,
        result.stage,
        result.findings,
        sha256(bytes),
        bytes.byteLength,
      );
      await deps.removeQuarantine([job.path]);
      return "rejected";
    }

    // La ruta lleva la hora: un intento que llega tarde no pisa la del bueno.
    const filePath = uploadPath({
      userId: job.creator_id,
      artifactId: job.artifact_id,
      purpose: "package",
      fileName: job.file_name,
    });
    await deps.storeFinal(filePath, result.zip);
    stored = filePath;
    const replaced = await deps.complete(job, {
      version,
      filePath,
      fileSize: result.zip.byteLength,
      sha256: sha256(result.zip),
      manifest: result.manifest,
      docs: result.docs,
      findings: result.findings,
    });
    if (!replaced) {
      await deps.removeFinal([filePath]);
      return "none";
    }
    stored = null;
    if (replaced.length) await deps.removeFinal(replaced);
    await deps.removeQuarantine([job.path]);
    return "scanned";
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = await deps.retry(job, message);
    // Si el intento ya no vale, puede que la versión sí se creara: no se borra.
    if (stored && status) await deps.removeFinal([stored]);
    if (status) await deps.report(error, status);
    return "retry";
  }
}
