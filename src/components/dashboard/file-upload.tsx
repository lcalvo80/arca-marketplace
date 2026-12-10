"use client";

import { CheckCircle2Icon, UploadCloudIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useId, useRef, useState } from "react";
import {
  finalizeUpload,
  prepareUpload,
} from "@/app/[locale]/dashboard/actions";
import type { UploadPurpose } from "@/lib/creator/paths";
import type { Finding } from "@/lib/upload/findings";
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
  disabled?: boolean;
  onUploaded?: () => void;
};

type State =
  | { phase: "idle" }
  | { phase: "uploading"; progress: number; name: string }
  | { phase: "checking"; name: string }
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

export function FileUpload({
  artifactId,
  purpose,
  label,
  hint,
  accept,
  version,
  disabled,
  onUploaded,
}: Props) {
  const t = useTranslations("dashboardUpload");
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>({ phase: "idle" });
  const [dragging, setDragging] = useState(false);
  const busy = state.phase === "uploading" || state.phase === "checking";

  async function upload(file: File) {
    setState({ phase: "uploading", progress: 0, name: file.name });
    const prepared = await prepareUpload({
      artifactId,
      purpose,
      fileName: file.name,
      size: file.size,
      version: version?.version,
    });
    if (!prepared.ok) {
      setState({ phase: "error", message: prepared.error });
      return;
    }
    const sent = await put(prepared.signedUrl, file, (progress) =>
      setState({ phase: "uploading", progress, name: file.name }),
    );
    if (!sent) {
      setState({
        phase: "error",
        message: t("interrupted"),
      });
      return;
    }
    setState({ phase: "checking", name: file.name });
    const result = await finalizeUpload({
      artifactId,
      purpose,
      path: prepared.path,
      fileName: file.name,
      version,
    });
    if (!result.ok) {
      setState({
        phase: "error",
        message: result.error,
        findings: result.findings,
      });
      return;
    }
    setState({ phase: "done", name: file.name, findings: result.findings });
    onUploaded?.();
    router.refresh();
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
