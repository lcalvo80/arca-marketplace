import { CheckIcon, XIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { CompatibilityEntry } from "@/lib/catalog/queries";

function targetName(c: CompatibilityEntry) {
  return [c.client, c.plan, c.importMode].filter(Boolean).join(" · ");
}

/**
 * POR-02: la ficha solo muestra como compatible lo probado y vigente; los
 * fallos se declaran y lo demás queda «sin verificar».
 */
export function ProductCompatibility({
  entries,
}: {
  entries: CompatibilityEntry[];
}) {
  const t = useTranslations("artifact.compat");
  const format = useFormatter();
  const tested = entries.filter((e) => e.state === "tested");
  const failed = entries.filter((e) => e.state === "failed");
  const pending = entries.filter(
    (e) => e.state === "untested" || e.state === "stale",
  );
  return (
    <section
      aria-labelledby="compat-title"
      className="bg-card space-y-3 rounded-2xl border p-5"
    >
      <h2 id="compat-title" className="font-semibold">
        {t("title")}
      </h2>
      {tested.length === 0 && failed.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("none")}</p>
      ) : (
        <>
          <p className="text-muted-foreground text-xs">{t("intro")}</p>
          <ul className="space-y-2 text-sm">
            {tested.map((e) => (
              <li key={targetName(e)} className="flex gap-2">
                <CheckIcon
                  className="text-link mt-0.5 size-4 shrink-0"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <span>
                  {t("tested", { target: targetName(e) })}
                  {e.testedAt ? (
                    <span className="text-muted-foreground">
                      {" "}
                      ·{" "}
                      {t("testedOn", {
                        date: format.dateTime(new Date(e.testedAt), {
                          dateStyle: "medium",
                        }),
                      })}
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
            {failed.map((e) => (
              <li key={targetName(e)} className="flex gap-2">
                <XIcon
                  className="text-destructive mt-0.5 size-4 shrink-0"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <span>
                  {t("failed", { target: targetName(e) })}
                  {e.notes ? (
                    <span className="text-muted-foreground"> · {e.notes}</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {pending.length > 0 ? (
        <p className="text-muted-foreground text-xs">
          {t("pending", {
            targets: pending
              .map((e) =>
                e.state === "stale"
                  ? t("stale", { target: targetName(e) })
                  : targetName(e),
              )
              .join(", "),
          })}
        </p>
      ) : null}
    </section>
  );
}
