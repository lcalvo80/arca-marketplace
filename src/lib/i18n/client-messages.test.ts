// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import es from "../../../messages/es.json";
import { CLIENT_NAMESPACES, clientMessages } from "./client-messages";

const SRC = resolve("src");
const read = (file: string) => readFileSync(file, "utf8");
const isDirective = (code: string, name: string) =>
  new RegExp(
    `^\\s*(?:/\\*[\\s\\S]*?\\*/\\s*|//.*\\n\\s*)*["']${name}["']`,
  ).test(code);

function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith("@/")
    ? join(SRC, spec.slice(2))
    : spec.startsWith(".")
      ? resolve(dirname(from), spec)
      : null;
  if (!base) return null;
  return (
    [`${base}.tsx`, `${base}.ts`, join(base, "index.ts")].find(existsSync) ??
    null
  );
}

/** Textos que usa el código que llega al navegador, siguiendo sus imports. */
function namespacesInBrowser(): Set<string> {
  const pending = readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f) && !f.includes(".test."))
    .map((f) => join(SRC, f))
    .filter((f) => isDirective(read(f), "use client"));
  const seen = new Set<string>();
  const found = new Set<string>();
  while (pending.length > 0) {
    const file = pending.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    const code = read(file);
    // Las acciones de servidor no viajan al navegador.
    if (isDirective(code, "use server")) continue;
    for (const [, ns] of code.matchAll(/useTranslations\(\s*["']([^"'.]+)/g))
      found.add(ns);
    for (const [, spec] of code.matchAll(
      /import\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/g,
    )) {
      const target = resolveImport(file, spec);
      if (target) pending.push(target);
    }
  }
  return found;
}

describe("textos para el navegador", () => {
  it("la lista tiene justo los grupos que usan los componentes de cliente", () => {
    expect([...CLIENT_NAMESPACES].sort()).toEqual(
      [...namespacesInBrowser()].sort(),
    );
  });

  it("deja fuera los demás textos", () => {
    const sent = clientMessages(es);
    expect(Object.keys(sent).sort()).toEqual([...CLIENT_NAMESPACES].sort());
    expect(JSON.stringify(sent).length).toBeLessThan(
      JSON.stringify(es).length * 0.6,
    );
  });
});
