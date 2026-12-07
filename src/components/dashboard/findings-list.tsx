import { AlertTriangleIcon, OctagonXIcon } from "lucide-react";
import type { Finding } from "@/lib/upload/findings";

export function FindingsList({ findings }: { findings: readonly Finding[] }) {
  if (findings.length === 0) return null;
  return (
    <ul className="space-y-2 text-sm">
      {findings.map((f, i) => {
        const Icon = f.severity === "block" ? OctagonXIcon : AlertTriangleIcon;
        return (
          <li key={`${f.code}-${f.file ?? ""}-${i}`} className="flex gap-2">
            <Icon
              className={`mt-0.5 size-4 shrink-0 ${f.severity === "block" ? "text-destructive" : "text-amber-600 dark:text-amber-400"}`}
              strokeWidth={1.5}
              aria-hidden
            />
            <span>
              <span className="sr-only">
                {f.severity === "block" ? "Bloqueante: " : "Aviso: "}
              </span>
              {f.message}
              {f.file ? (
                <span className="text-muted-foreground"> ({f.file})</span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
