import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { analyzePackage, type ScanInput } from "./analyze";

/*
 * Programa que corre dentro del entorno aislado. `scripts/analizador.mjs` lo
 * junta en un solo archivo (.analizador/analizador.mjs) antes de construir la
 * web. Lee entrada.zip y entrada.json de la carpeta que recibe y deja ahí
 * resultado.json y, si el paquete pasa, final.zip.
 */
const dir = process.argv[2];
const input = JSON.parse(
  readFileSync(join(dir, "entrada.json"), "utf8"),
) as ScanInput;
const result = analyzePackage(
  input,
  new Uint8Array(readFileSync(join(dir, "entrada.zip"))),
);
if (result.ok) {
  const { zip, ...report } = result;
  writeFileSync(join(dir, "final.zip"), zip);
  writeFileSync(join(dir, "resultado.json"), JSON.stringify(report));
} else {
  writeFileSync(join(dir, "resultado.json"), JSON.stringify(result));
}
