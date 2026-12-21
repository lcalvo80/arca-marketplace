#!/usr/bin/env node
/*
 * Control automático del contenido de marca.
 *
 * - Como hook de Claude Code (PostToolUse, ver .claude/settings.json):
 *     node scripts/contenido/validar.mjs --hook
 *   Lee el JSON del hook por la entrada estándar. Si el archivo guardado está
 *   en contenido/<pieza>/, comprueba la pieza y, si algo falla, sale con
 *   código 2: Claude Code le enseña los problemas al agente para que los corrija.
 * - A mano: node scripts/contenido/validar.mjs [contenido/<pieza> …]
 *   Sin argumentos, comprueba todas las piezas.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { camposBrief, validarArchivo, validarCarpeta } from "./reglas.mjs";

const RAIZ = resolve(fileURLToPath(import.meta.url), "../../..");
const CONTENIDO = join(RAIZ, "contenido");

/** Carpeta de pieza de una ruta, o null si no es contenido de una pieza. */
function carpetaDePieza(ruta) {
  const rel = relative(CONTENIDO, resolve(RAIZ, ruta));
  if (rel.startsWith("..") || rel === "") return null;
  const [pieza] = rel.split(sep);
  // _plantillas, README.md y similares no son piezas.
  if (!pieza || pieza.startsWith("_") || pieza.includes(".")) return null;
  return join(CONTENIDO, pieza);
}

function listar(dir, base = dir) {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    return statSync(ruta).isDirectory()
      ? listar(ruta, base)
      : [relative(base, ruta).split(sep).join("/")];
  });
}

function validarPieza(dir) {
  const archivos = listar(dir);
  const problemas = validarCarpeta(archivos);
  const brief = archivos.includes("brief.md")
    ? readFileSync(join(dir, "brief.md"), "utf8")
    : "";
  const campos = camposBrief(brief);
  const demo = /^s[ií]/i.test(campos["Demo"] ?? "");
  const cta = campos["CTA"] ?? "";
  for (const archivo of archivos.filter((a) => !a.includes("/")))
    for (const p of validarArchivo(
      archivo,
      readFileSync(join(dir, archivo), "utf8"),
      { demo, cta },
    ))
      problemas.push(`${archivo}: ${p}`);
  return problemas;
}

function informe(dir, problemas) {
  const nombre = relative(RAIZ, dir);
  return problemas.length
    ? `✗ ${nombre}\n${problemas.map((p) => `  - ${p}`).join("\n")}`
    : `✓ ${nombre}`;
}

async function modoHook() {
  let entrada = "";
  for await (const trozo of process.stdin) entrada += trozo;
  let ruta;
  try {
    ruta = JSON.parse(entrada)?.tool_input?.file_path;
  } catch {
    return 0;
  }
  const dir = ruta ? carpetaDePieza(ruta) : null;
  if (!dir || !existsSync(dir)) return 0;
  const problemas = validarPieza(dir);
  if (!problemas.length) return 0;
  process.stderr.write(
    `Control de contenido: corrige esto antes de pasar la pieza al revisor.\n${informe(dir, problemas)}\n`,
  );
  return 2;
}

function modoManual(rutas) {
  const dirs = rutas.length
    ? rutas.map(carpetaDePieza).filter(Boolean)
    : existsSync(CONTENIDO)
      ? readdirSync(CONTENIDO)
          .map((n) => carpetaDePieza(join("contenido", n)))
          .filter((d) => d && statSync(d).isDirectory())
      : [];
  let fallos = 0;
  for (const dir of [...new Set(dirs)]) {
    const problemas = validarPieza(dir);
    if (problemas.length) fallos++;
    console.log(informe(dir, problemas));
  }
  if (!dirs.length) console.log("No hay piezas que comprobar.");
  return fallos ? 1 : 0;
}

const args = process.argv.slice(2);
process.exitCode = args.includes("--hook")
  ? await modoHook()
  : modoManual(args);
