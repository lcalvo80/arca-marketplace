import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ALERT_AREAS } from "./report";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory()
      ? files(path)
      : /\.tsx?$/.test(name)
        ? [path]
        : [];
  });
}

describe("áreas de alerta (R4)", () => {
  it("cada área tiene su alerta en la guía de observabilidad", () => {
    const guide = readFileSync(
      "docs/runbooks/activar-observabilidad.md",
      "utf8",
    );
    for (const area of Object.keys(ALERT_AREAS))
      expect(guide, area).toContain(`\`${area}\``);
  });

  it("el código solo usa áreas conocidas", () => {
    const used = new Set<string>();
    for (const file of files("src")) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/reportError\(\s*[^,]+,\s*"([^"]+)"/g))
        used.add(m[1]);
    }
    expect(used.size).toBeGreaterThan(0);
    for (const area of used) expect(Object.keys(ALERT_AREAS)).toContain(area);
  });
});
