"use client";

import { CheckCircle2Icon, UploadCloudIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  finalizePackageUpload,
  finalizeUpload,
  packageUploadStatus,
  preparePackageUpload,
  prepareUpload,
  type PackageStatus,
} from "@/app/[locale]/dashboard/actions";
import type { UploadPurpose } from "@/lib/creator/paths";
import type { Finding } from "@/lib/upload/findings";
import { PACKAGE_MAX_BYTES } from "@/lib/upload/limits";
import { cn } from "@/lib/utils";
import { FindingsList } from "./findings-list";

type Props = {
  artifactId: string;
  purpose: UploadPurpose;
  label: string;
  hint: string;
  accept: string;
  /** Para una versión nueva de un artefacto publicado. */
  version?: { version: string; changelogMd: string; instructionsMd?: string };
  /** Análisis del paquete que ya estaba en marcha al abrir la página. */
  running?: { uploadId: string; name: string } | null;
  disabled?: boolean;
  onUploaded?: () => void;
};

type State =
  | { phase: "idle" }
  | { phase: "uploading"; progress: number; name: string }
  | { phase: "checking"; name: string }
  | { phase: "analyzing"; name: string }
  | { phase: "done"; name: string; findings: Finding[] }
  | { phase: "error"; message: string; findings?: Finding[] };

/** Sube un archivo a Supabase con una URL firmada, mostrando el progreso real. */
function put(
  url: string,
  file: File,
  onProgress: (p: number) => void,
): Promise<boolean> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader(
      "content-type",
      file.type || "application/octet-stream",
    );
    xhr.setRequestHeader("x-upsert", "false");
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (key) xhr.setRequestHeader("apikey", key);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable)
        onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
    xhr.onerror = () => resolve(false);
    xhr.send(file);
  });
}

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await file.arrayBuffer(),
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export function FileUpload({
  artifactId,
  purpose,
  label,
  hint,
  accept,
  version,
  running,
  disabled,
  onUploaded,
}: Props) {
  const t = useTranslations("dashboardUpload");
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>(
    running ? { phase: "analyzing", name: running.name } : { phase: "idle" },
  );
  const [dragging, setDragging] = useState(false);
  const busy =
    state.phase === "uploading" ||
    state.phase === "checking" ||
    state.phase === "analyzing";
  // Al salir de la página se deja de preguntar; el análisis sigue solo.
  const alive = useRef(true);

  const succeed = useCallback(
    (name: string, findings: Finding[]) => {
      setState({ phase: "done", name, findings });
      onUploaded?.();
      router.refresh();
    },
    [onUploaded, router],
  );

  /** Pregunta cómo va el análisis del paquete hasta que termina. */
  const follow = useCallback(
    async (uploadId: string, name: string, first?: PackageStatus) => {
      let status = first ?? (await packageUploadStatus(uploadId));
      for (let n = 0; alive.current && status.state === "working"; n++) {
        setState({ phase: "analyzing", name });
        await new Promise((r) => setTimeout(r, n < 15 ? 2000 : 10_000));
        if (!alive.current) return;
        // Un corte de red no da por perdido el análisis: se vuelve a preguntar.
        status = await packageUploadStatus(uploadId).catch(
          (): PackageStatus => ({ state: "working" }),
        );
      }
      if (!alive.current) return;
      if (status.state === "done") succeed(name, status.findings);
      else if (status.state === "error")
        setState({
          phase: "error",
          message: status.error,
          findings: status.findings,
        });
    },
    [succeed],
  );

  const runningId = running?.uploadId;
  const runningName = running?.name ?? "";
  const followed = useRef<string | null>(null);
  useEffect(() => {
    alive.current = true;
    if (runningId && followed.current !== runningId) {
      followed.current = runningId;
      void follow(runningId, runningName);
    }
    return () => {
      alive.current = false;
      followed.current = null;
    };
    // Solo al abrir la página: `follow` cambia con cada repintado del padre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runningId]);

  async function send(url: string, file: File): Promise<boolean> {
    const sent = await put(url, file, (progress) =>
      setState({ phase: "uploading", progress, name: file.name }),
    );
    setState(
      sent
        ? { phase: "checking", name: file.name }
        : { phase: "error", message: t("interrupted") },
    );
    return sent;
  }

  async function uploadPackage(file: File) {
    const prepared = await preparePackageUpload({
      artifactId,
      fileName: file.name,
      size: file.size,
      // Un archivo vacío o enorme lo rechaza el servidor sin leerlo aquí.
      sha256:
        file.size <= PACKAGE_MAX_BYTES ? await sha256Hex(file) : "0".repeat(64),
      version,
    });
    if (!prepared.ok) {
      setState({ phase: "error", message: prepared.error });
      return;
    }
    if (!(await send(prepared.signedUrl, file))) return;
    // Para no seguirlo dos veces si la página se refresca mientras tanto.
    followed.current = prepared.uploadId;
    await follow(
      prepared.uploadId,
      file.name,
      await finalizePackageUpload(prepared.uploadId),
    );
  }

  async function upload(file: File) {
    setState({ phase: "uploading", progress: 0, name: file.name });
    if (purpose === "package") return uploadPackage(file);
    const prepared = await prepareUpload({
      artifactId,
      purpose,
      fileName: file.name,
      size: file.size,
    });
    if (!prepared.ok) {
      setState({ phase: "error", message: prepared.error });
      return;
    }
    if (!(await send(prepared.signedUrl, file))) return;
    const result = await finalizeUpload({
      artifactId,
      purpose,
      path: prepared.path,
    });
    if (!result.ok) {
      setState({
        phase: "error",
        message: result.error,
        findings: result.findings,
      });
      return;
    }
    succeed(file.name, result.findings);
  }

  function pick(files: FileList | null) {
    const file = files?.[0];
    if (file && !busy && !disabled) void upload(file);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-3">
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files);
        }}
        className={cn(
          "bg-card flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition",
          "focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-3",
          dragging && "border-ring bg-muted",
          (busy || disabled) && "cursor-not-allowed opacity-70",
        )}
      >
        <UploadCloudIcon
          className="text-link size-7"
          strokeWidth={1.5}
          aria-hidden
        />
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground text-sm">{hint}</span>
        <span className="text-muted-foreground text-xs">{t("drop")}</span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          disabled={busy || disabled}
          className="sr-only"
          onChange={(e) => pick(e.target.files)}
        />
      </label>

      <div aria-live="polite" className="space-y-2 text-sm">
        {state.phase === "uploading" ? (
          <div className="space-y-1">
            <p>
              {t("uploading", { name: state.name, progress: state.progress })}
            </p>
            <progress
              className="accent-primary h-2 w-full"
              max={100}
              value={state.progress}
            >
              {t("progress", { progress: state.progress })}
            </progress>
          </div>
        ) : null}
        {state.phase === "checking" ? (
          <p>{t("checking", { name: state.name })}</p>
        ) : null}
        {state.phase === "analyzing" ? (
          <p>{t("analyzing", { name: state.name })}</p>
        ) : null}
        {state.phase === "done" ? (
          <div className="space-y-2">
            <p className="flex items-center gap-2">
              <CheckCircle2Icon
                className="text-link size-4"
                strokeWidth={1.5}
                aria-hidden
              />
              {t("done", { name: state.name })}
              {state.findings.length > 0 ? t("watch") : ""}
            </p>
            <FindingsList findings={state.findings} />
          </div>
        ) : null}
        {state.phase === "error" ? (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">{state.message}</p>
            {state.findings ? <FindingsList findings={state.findings} /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
