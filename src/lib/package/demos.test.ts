import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { scanText } from "@/lib/upload/scan";
import { assemblePackage } from "./assemble";
import { findLibraryReferences } from "./dependencies";
import { createZip } from "./zip-writer";

/**
 * Catálogo piloto D01–D05 (docs/producto/artefactos-demo-v1.md) y muestras
 * M06–M10 de POR-01: los diez paquetes de demos/ tienen que pasar la misma validación que cualquier
 * subida de un creador (PKG-01, PKG-02, PKG-03, PKG-05) y el análisis
 * estático sin avisos (SEC-02).
 */

const SLUGS = [
  "project-control-studio",
  "automation-roi-lab",
  "csv-insight-studio",
  "trip-planner-studio",
  "quiz-studio",
  // Muestras M06–M10 de la prueba de portabilidad POR-01.
  "muestra-calculadora",
  "muestra-graficos",
  "muestra-tres-en-raya",
  "muestra-formulario",
  "muestra-editor",
];
const PRODUCT = "22222222-2222-4222-8222-222222222222";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function packageFiles(slug: string) {
  const dir = join(process.cwd(), "demos", slug, "paquete");
  return walk(dir).map((p) => ({
    name: relative(dir, p).split("\\").join("/"),
    data: new Uint8Array(readFileSync(p)),
  }));
}

describe.each(SLUGS)("paquete %s", (slug) => {
  const files = packageFiles(slug);
  const html = new TextDecoder().decode(
    files.find((f) => f.name === "artifact.html")!.data,
  );

  it("pasa la validación de Glivik sin bloqueos ni avisos", () => {
    const result = assemblePackage({
      bytes: createZip(files),
      productId: PRODUCT,
      version: "1.0.0",
      license: "personal",
    });
    expect(result.findings).toEqual([]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.manifest.locales).toEqual(["es", "en"]);
    expect(result.manifest.dependencies).toEqual([]);
    expect(result.manifest.licenseId).toBe("glivik-personal-v1");
    expect(result.docs.prompt).toContain("Adjunto artifact.html");
  });

  it("artifact.html no usa red, eval, almacenamiento ni bibliotecas externas", () => {
    expect(scanText(html)).toEqual([]);
    expect(findLibraryReferences(html)).toEqual([]);
    expect(html).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|innerHTML|outerHTML|insertAdjacentHTML|document\.write/,
    );
    expect(html).not.toMatch(
      /<(script|link|img|iframe)[^>]+(src|href)=["']?https?:/i,
    );
    expect(html).toContain("connect-src 'none'");
  });

  it("incluye un ejemplo JSON con schemaVersion 1", () => {
    const example = files.find((f) => f.name === "examples/ejemplo.json");
    expect(example).toBeDefined();
    const parsed = JSON.parse(new TextDecoder().decode(example!.data));
    expect(parsed).toMatchObject({ schemaVersion: 1, app: slug });
  });
});
