import { AlertTriangleIcon, OctagonXIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { Finding } from "@/lib/upload/findings";

/** Códigos cuyo texto traducido necesita datos (`params`). */
const NEEDS_PARAMS = new Set([
  "zip-too-many",
  "manifest-sensitive",
  "pkg-undeclared-dependency",
  "manifest-version",
]);

export function FindingsList({ findings }: { findings: readonly Finding[] }) {
  const t = useTranslations("dashboard.findings");
  const spanish = useLocale() === "es";
  // Los avisos se generan (y se guardan) en español: en español se muestran
  // tal cual; en otro idioma, traducidos por su código si lo conocemos.
  const message = (f: Finding) => {
    const key = `codes.${f.code}` as "codes.miner";
    // Avisos antiguos sin datos: su texto original lleva ya los valores.
    if (spanish || !t.has(key) || (NEEDS_PARAMS.has(f.code) && !f.params))
      return f.message;
    return t(key, f.params as Record<string, string | number> | undefined);
  };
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
                {f.severity === "block" ? t("block") : t("warn")}
              </span>
              {message(f)}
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
