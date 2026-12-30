// Junta el analizador de paquetes y lo que usa en un solo archivo, que se copia
// al entorno aislado (MOD-01, ADR 0011). Se ejecuta antes de construir la web.
import { fileURLToPath } from "node:url";
import { build } from "rolldown";

const root = fileURLToPath(new URL("..", import.meta.url));
await build({
  cwd: root,
  input: "src/lib/scanner/entry.ts",
  platform: "node",
  resolve: { alias: { "@": `${root}src` } },
  output: {
    file: ".analizador/analizador.mjs",
    format: "esm",
    codeSplitting: false,
  },
  logLevel: "warn",
});
