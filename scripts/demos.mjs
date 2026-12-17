#!/usr/bin/env node
/**
 * Catálogo piloto D01–D05 (docs/producto/artefactos-demo-v1.md) y muestras
 * M06–M10 de la prueba de portabilidad POR-01.
 *
 *   node scripts/demos.mjs build   → genera demos/<slug>/paquete/artifact.html
 *   node scripts/demos.mjs examples → exporta el JSON del ejemplo de cada demo a examples/ejemplo.json
 *   node scripts/demos.mjs zip     → genera demos/dist/<slug>-<versión>.zip y HUELLAS.md
 *
 * El artifact.html es un único archivo: base común (demos/_comun) + código del
 * producto (demos/<slug>/src). Las huellas SHA-256 se calculan aquí, nunca a mano.
 */
import { createHash } from "node:crypto";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "demos");
const COMMON = join(ROOT, "_comun");
export const SLUGS = [
  "project-control-studio",
  "automation-roi-lab",
  "csv-insight-studio",
  "trip-planner-studio",
  "quiz-studio",
];
/**
 * Muestras M06–M10 de la prueba de portabilidad POR-01
 * (docs/producto/portabilidad/protocolo-por-01.md). No son productos a la venta:
 * con D01–D05 completan los 10 artefactos que se reconstruyen en otra cuenta.
 */
export const MUESTRAS = [
  "muestra-calculadora",
  "muestra-graficos",
  "muestra-tres-en-raya",
  "muestra-formulario",
  "muestra-editor",
];
const ALL = [...SLUGS, ...MUESTRAS];

const read = (p) => readFileSync(p, "utf8");
const indent = (text, n) =>
  text
    .split("\n")
    .map((l) => (l ? " ".repeat(n) + l : l))
    .join("\n");

function build(slug) {
  const src = join(ROOT, slug, "src");
  const meta = JSON.parse(read(join(src, "meta.json")));
  const appCss = (() => {
    try {
      return read(join(src, "app.css"));
    } catch {
      return "";
    }
  })();
  const accent = `:root { --accent: ${meta.accent}; --accent-soft: ${meta.accentSoft}; }\n`;
  const css = read(join(COMMON, "core.css")) + accent + appCss;
  const js = `${read(join(COMMON, "core.js"))}\n${read(join(src, "app.js"))}`;
  if (/<\/script/i.test(js))
    throw new Error(`${slug}: el JS no puede contener </script`);
  const tabs = meta.tabs
    .map(
      (tab) =>
        `<button type="button" data-tab="${tab}" data-i18n="tab.${tab}">${tab}</button>`,
    )
    .join("\n");
  const html = read(join(COMMON, "shell.html"))
    .replaceAll("{{TITLE}}", meta.title)
    .replaceAll("{{VERSION}}", meta.version)
    .replace("{{TABS}}", () => indent(tabs, 8))
    .replace("{{PANELS}}", () =>
      indent(read(join(src, "panels.html")).trimEnd(), 6),
    )
    .replace("{{CSS}}", () => indent(css.trimEnd(), 6))
    .replace("/*{{JS}}*/", () => indent(js.trimEnd(), 6));
  const out = join(ROOT, slug, "paquete", "artifact.html");
  writeFileSync(out, html);
  return out;
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const sha256 = (data) => createHash("sha256").update(data).digest("hex");

/** Zip mínimo y reproducible (fecha fija, orden por ruta), como src/lib/package/zip-writer.ts. */
function createZip(files) {
  const sorted = [...files].sort((a, b) => (a.name < b.name ? -1 : 1));
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const file of sorted) {
    const name = Buffer.from(file.name, "utf8");
    const raw = file.data;
    const comp = deflateRawSync(raw, { level: 9 });
    const crc = crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(33, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, comp);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(33, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += 30 + name.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(sorted.length, 8);
  end.writeUInt16LE(sorted.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

function zipAll() {
  const dist = join(ROOT, "dist");
  mkdirSync(dist, { recursive: true });
  const lines = [
    "# Huellas de los paquetes",
    "",
    "Generado por `node scripts/demos.mjs zip`. No editar a mano.",
    "",
  ];
  for (const slug of ALL) {
    const pkgDir = join(ROOT, slug, "paquete");
    const meta = JSON.parse(read(join(ROOT, slug, "src", "meta.json")));
    const files = walk(pkgDir).map((p) => ({
      name: relative(pkgDir, p).split("\\").join("/"),
      data: readFileSync(p),
    }));
    const zip = createZip(files);
    const zipName = `${slug}-${meta.version}.zip`;
    writeFileSync(join(dist, zipName), zip);
    lines.push(`## ${meta.id} · ${meta.title} ${meta.version}`, "");
    lines.push(
      `ZIP \`${zipName}\`: ${zip.length} bytes · SHA-256 \`${sha256(zip)}\``,
      "",
    );
    lines.push("| Archivo | Bytes | SHA-256 |", "| --- | ---: | --- |");
    for (const f of [...files].sort((a, b) => (a.name < b.name ? -1 : 1)))
      lines.push(`| ${f.name} | ${f.data.length} | \`${sha256(f.data)}\` |`);
    lines.push("");
  }
  writeFileSync(join(dist, "HUELLAS.md"), lines.join("\n"));
  console.log(`Paquetes en ${relative(process.cwd(), dist)}`);
}

/** Abre cada demo en Chromium, pulsa «Exportar» y guarda el JSON real del ejemplo. */
async function examples() {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  );
  const page = await browser.newPage();
  for (const slug of ALL) {
    const file = join(ROOT, slug, "paquete", "artifact.html");
    await page.goto(`file://${file}`);
    const panel = await page
      .locator("#settings-body")
      .evaluate((n) => n.closest("section").id);
    await page.click(`nav.tabs [data-tab="${panel.replace("panel-", "")}"]`);
    await page.click("#btn-export");
    const text = await page.inputValue("#export-text");
    writeFileSync(
      join(ROOT, slug, "paquete", "examples", "ejemplo.json"),
      `${text}\n`,
    );
    console.log(`→ ${slug}/paquete/examples/ejemplo.json`);
  }
  await browser.close();
}

const cmd = process.argv[2];
if (cmd === "examples") {
  await examples();
} else if (cmd === "build" || cmd === "zip") {
  for (const slug of ALL) {
    try {
      statSync(join(ROOT, slug, "src", "app.js"));
    } catch {
      continue;
    }
    console.log(`→ ${relative(process.cwd(), build(slug))}`);
  }
  if (cmd === "zip") zipAll();
} else {
  console.error("Uso: node scripts/demos.mjs build|examples|zip");
  process.exit(1);
}
