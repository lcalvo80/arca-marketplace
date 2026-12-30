// @vitest-environment node
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { Readable } from "node:stream";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createZip } from "@/lib/package/zip-writer";
import { analyzePackage, type ScanInput } from "./analyze";

vi.mock("server-only", () => ({}));
const sandbox = vi.hoisted(() => ({
  writeFiles: vi.fn(async () => {}),
  runCommand: vi.fn(async () => ({ exitCode: 0 })),
  readFile: vi.fn(),
  stop: vi.fn(async () => {}),
}));
const create = vi.hoisted(() => vi.fn(async () => sandbox));
vi.mock("@vercel/sandbox", () => ({ Sandbox: { create } }));

const { scanPackage } = await import("./run");
const zip = createZip(
  ["artifact.html", "INSTALL.md", "PROMPT.md", "LICENSE.md", "TESTS.md"].map(
    (name) => ({ name, data: new TextEncoder().encode(`<p>${name}</p>`) }),
  ),
);
const input: ScanInput = {
  fileName: "app.zip",
  sha256: createHash("sha256").update(zip).digest("hex"),
  productId: "11111111-1111-4111-8111-111111111111",
  version: "1.0.0",
  license: "personal",
};

beforeAll(() => {
  execFileSync(process.execPath, ["scripts/analizador.mjs"]);
});
afterEach(() => vi.unstubAllEnvs());

describe("scanPackage (MOD-01)", () => {
  it("el proceso aparte da el mismo resultado que el código", async () => {
    vi.stubEnv("VERCEL", "");
    const r = await scanPackage(input, zip);
    const direct = analyzePackage(input, zip);
    if (!r.ok || !direct.ok) throw new Error("Debería pasar");
    expect({ ...r, zip: null }).toEqual({ ...direct, zip: null });
    expect(Buffer.from(r.zip).equals(Buffer.from(direct.zip))).toBe(true);
    expect(create).not.toHaveBeenCalled();
  });

  it("un paquete malo se rechaza con sus motivos", async () => {
    vi.stubEnv("VERCEL", "");
    expect(
      await scanPackage({ ...input, sha256: "0".repeat(64) }, zip),
    ).toMatchObject({ ok: false, findings: [{ code: "upload-mismatch" }] });
  });

  /** La máquina aislada de mentira ejecuta el análisis y sirve los archivos. */
  function fakeOutput(files: Record<string, Uint8Array | string>) {
    sandbox.readFile.mockImplementation(async ({ path }: { path: string }) => {
      const data = files[path.split("/").pop() ?? ""];
      return data === undefined ? null : Readable.from([Buffer.from(data)]);
    });
  }

  it("en Vercel usa una máquina sin red ni claves, que se apaga siempre", async () => {
    vi.stubEnv("VERCEL", "1");
    const direct = analyzePackage(input, zip);
    if (!direct.ok) throw new Error("Debería pasar");
    const { zip: final, ...report } = direct;
    fakeOutput({
      "resultado.json": JSON.stringify(report),
      "final.zip": final,
    });
    expect(await scanPackage(input, zip)).toMatchObject({ ok: true });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ networkPolicy: "deny-all", persistent: false }),
    );
    expect(create.mock.calls[0]).not.toHaveProperty("0.env");
    expect(sandbox.stop).toHaveBeenCalledOnce();
  });

  it("un informe vacío, enorme o ausente cuenta como fallo", async () => {
    vi.stubEnv("VERCEL", "1");
    const cases: Record<string, string>[] = [
      {},
      { "resultado.json": "{}" },
      { "resultado.json": "x".repeat(2 ** 21) },
    ];
    for (const report of cases) {
      sandbox.stop.mockClear();
      fakeOutput(report);
      await expect(scanPackage(input, zip)).rejects.toThrow();
      expect(sandbox.stop).toHaveBeenCalledOnce();
    }
  });

  it("si el analizador se corta (tiempo o memoria), falla", async () => {
    vi.stubEnv("VERCEL", "1");
    sandbox.runCommand.mockResolvedValueOnce({ exitCode: 137 });
    await expect(scanPackage(input, zip)).rejects.toThrow("137");
  });

  it("si la máquina aislada no está disponible, falla: no analiza en la web", async () => {
    vi.stubEnv("VERCEL", "1");
    create.mockRejectedValueOnce(new Error("cupo agotado"));
    await expect(scanPackage(input, zip)).rejects.toThrow("cupo agotado");
  });

  it("el analizador no lleva nada que use red ni claves", () => {
    const code = readFileSync(".analizador/analizador.mjs", "utf8");
    expect(code).not.toMatch(/process\.env\.|supabase|node:https?|node:net/);
  });
});
