import "server-only";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PACKAGE_MAX_BYTES } from "@/lib/upload/limits";
import type { ScanInput, ScanResult } from "./analyze";
import { readScanOutput, REPORT_MAX_BYTES } from "./output";

/*
 * Dónde se analiza un paquete (MOD-01, ADR 0011):
 * - En Vercel, en una máquina virtual desechable (Vercel Sandbox) sin red, sin
 *   claves y con tiempo y memoria limitados.
 * - En local y en la CI, en un proceso aparte con los permisos de Node cerrados
 *   y sin variables de entorno. En Vercel no se usa nunca: si la máquina aislada
 *   no está disponible, el análisis falla y se reintenta.
 */

const TIMEOUT_MS = 60_000;
const HEAP = "--max-old-space-size=768";

/** Carpeta de trabajo dentro de la máquina aislada. */
const REMOTE_DIR = "/tmp/analisis";

/** Lee hasta el tope: lo que hay dentro ha manejado un archivo dudoso. */
async function readLimited(
  stream: NodeJS.ReadableStream | null,
  maxBytes: number,
): Promise<Buffer | null> {
  if (!stream) return null;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream) {
    const part = Buffer.from(chunk as Uint8Array);
    size += part.byteLength;
    if (size > maxBytes) throw new Error("El resultado es demasiado grande");
    chunks.push(part);
  }
  return Buffer.concat(chunks);
}

/** El analizador en un solo archivo (`pnpm analizador`). */
function analyzerCode(): Promise<Buffer> {
  return readFile(
    /* turbopackIgnore: true */ join(
      process.cwd(),
      ".analizador",
      "analizador.mjs",
    ),
  );
}

export async function scanPackage(
  input: ScanInput,
  bytes: Uint8Array,
): Promise<ScanResult> {
  return process.env.VERCEL
    ? scanInSandbox(input, bytes)
    : scanInProcess(input, bytes);
}

async function scanInSandbox(
  input: ScanInput,
  bytes: Uint8Array,
): Promise<ScanResult> {
  const [{ Sandbox }, code] = await Promise.all([
    import("@vercel/sandbox"),
    analyzerCode(),
  ]);
  const sandbox = await Sandbox.create({
    persistent: false,
    networkPolicy: "deny-all",
    region: "fra1",
    resources: { vcpus: 1 },
    // Se apaga sola aunque este proceso muera.
    timeout: 2 * TIMEOUT_MS,
    tags: { uso: "analisis-paquete" },
  });
  try {
    await sandbox.writeFiles([
      { path: `${REMOTE_DIR}/analizador.mjs`, content: code },
      { path: `${REMOTE_DIR}/entrada.zip`, content: Buffer.from(bytes) },
      { path: `${REMOTE_DIR}/entrada.json`, content: JSON.stringify(input) },
    ]);
    const done = await sandbox.runCommand(
      "node",
      [HEAP, `${REMOTE_DIR}/analizador.mjs`, REMOTE_DIR],
      { timeoutMs: TIMEOUT_MS },
    );
    if (done.exitCode !== 0)
      throw new Error(`El analizador terminó con código ${done.exitCode}`);
    const report = await readLimited(
      await sandbox.readFile({ path: `${REMOTE_DIR}/resultado.json` }),
      REPORT_MAX_BYTES,
    );
    const zip = await readLimited(
      await sandbox.readFile({ path: `${REMOTE_DIR}/final.zip` }),
      PACKAGE_MAX_BYTES,
    );
    return readScanOutput(input, report, zip);
  } finally {
    await sandbox.stop().catch(() => {});
  }
}

async function scanInProcess(
  input: ScanInput,
  bytes: Uint8Array,
): Promise<ScanResult> {
  const dir = await realpath(await mkdtemp(join(tmpdir(), "analisis-")));
  try {
    await Promise.all([
      writeFile(join(dir, "analizador.mjs"), await analyzerCode()),
      writeFile(join(dir, "entrada.zip"), bytes),
      writeFile(join(dir, "entrada.json"), JSON.stringify(input)),
    ]);
    const code = await new Promise<number | null>((resolve, reject) => {
      const child = spawn(
        process.execPath,
        [
          "--permission",
          `--allow-fs-read=${dir}`,
          `--allow-fs-write=${dir}`,
          HEAP,
          join(dir, "analizador.mjs"),
          dir,
        ],
        // El entorno vacío evita que herede claves.
        {
          cwd: dir,
          env: {} as NodeJS.ProcessEnv,
          stdio: "ignore",
          timeout: TIMEOUT_MS,
          killSignal: "SIGKILL",
        },
      );
      child.on("error", reject);
      child.on("close", resolve);
    });
    if (code !== 0) throw new Error(`El analizador terminó con código ${code}`);
    const optional = (name: string) =>
      readFile(join(dir, name)).catch(() => null);
    return readScanOutput(
      input,
      await optional("resultado.json"),
      await optional("final.zip"),
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
