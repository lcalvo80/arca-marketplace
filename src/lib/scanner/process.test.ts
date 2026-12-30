import { describe, expect, it, vi } from "vitest";
import type { ScanResult } from "./analyze";
import { processUpload, type ScanDeps, type UploadJob } from "./process";

const CREATOR = "11111111-1111-4111-8111-111111111111";
const ARTIFACT = "22222222-2222-4222-8222-222222222222";
const job: UploadJob = {
  id: "33333333-3333-4333-8333-333333333333",
  attempt: 1,
  artifact_id: ARTIFACT,
  creator_id: CREATOR,
  file_name: "Mi app.zip",
  file_size: 3,
  sha256: "a".repeat(64),
  path: "cuarentena.zip",
  new_version: null,
  license: "personal",
  used_versions: ["1.0.0"],
};
const passed = {
  ok: true,
  findings: [],
  manifest: { version: "1.1.0" },
  docs: { prompt: "p", tests: "t" },
  zip: new Uint8Array([1, 2]),
} as unknown as ScanResult;

function deps(over: Partial<ScanDeps> = {}) {
  return {
    claim: vi.fn(async () => job),
    download: vi.fn(async () => new Uint8Array([1, 2, 3])),
    scan: vi.fn(async () => passed),
    storeFinal: vi.fn(async () => {}),
    removeFinal: vi.fn(async () => {}),
    removeQuarantine: vi.fn(async () => {}),
    complete: vi.fn(async () => [] as string[]),
    reject: vi.fn(async () => {}),
    retry: vi.fn(async () => "queued"),
    report: vi.fn(async () => {}),
    ...over,
  } as { [K in keyof ScanDeps]: ScanDeps[K] };
}

describe("processUpload (MOD-01)", () => {
  it("sin trabajo pendiente no hace nada", async () => {
    const d = deps({ claim: async () => null });
    expect(await processUpload(d)).toBe("none");
    expect(d.download).not.toHaveBeenCalled();
  });

  it("guarda el paquete final y crea la siguiente versión libre", async () => {
    const d = deps({ complete: vi.fn(async () => ["viejo.zip"]) });
    expect(await processUpload(d, job.id)).toBe("scanned");
    const [, result] = vi.mocked(d.complete).mock.calls[0];
    expect(result.version).toBe("1.1.0");
    expect(result.fileSize).toBe(2);
    expect(result.filePath).toMatch(
      new RegExp(`^${CREATOR}/${ARTIFACT}/package/\\d+-mi-app\\.zip$`),
    );
    expect(d.removeFinal).toHaveBeenCalledExactlyOnceWith(["viejo.zip"]);
    expect(d.removeQuarantine).toHaveBeenCalledWith([job.path]);
  });

  it("respeta el número de una versión nueva", async () => {
    const d = deps({ claim: async () => ({ ...job, new_version: "2.0.0" }) });
    await processUpload(d);
    expect(d.scan).toHaveBeenCalledWith(
      expect.objectContaining({ version: "2.0.0" }),
      expect.anything(),
    );
  });

  it("un paquete rechazado no llega al almacén final", async () => {
    const findings = [
      { code: "zip-slip", severity: "block" as const, message: "x" },
    ];
    const d = deps({
      scan: async () => ({ ok: false, stage: "validacion", findings }),
    });
    expect(await processUpload(d)).toBe("rejected");
    expect(d.reject).toHaveBeenCalledWith(
      job,
      "validacion",
      findings,
      expect.stringMatching(/^[0-9a-f]{64}$/),
      3,
    );
    expect(d.storeFinal).not.toHaveBeenCalled();
    expect(d.complete).not.toHaveBeenCalled();
    expect(d.removeQuarantine).toHaveBeenCalledWith([job.path]);
  });

  it.each(["download", "scan", "storeFinal", "complete", "reject"] as const)(
    "si falla «%s», vuelve a la cola y conserva la cuarentena",
    async (step) => {
      const fail = async () => {
        throw new Error("caído");
      };
      const d = deps({
        ...(step === "reject"
          ? {
              scan: async (): Promise<ScanResult> => ({
                ok: false,
                stage: "formato",
                findings: [],
              }),
            }
          : {}),
        [step]: fail,
      });
      expect(await processUpload(d)).toBe("retry");
      expect(d.retry).toHaveBeenCalledWith(job, "caído");
      expect(d.report).toHaveBeenCalledOnce();
      expect(d.removeQuarantine).not.toHaveBeenCalled();
      // El paquete final que quedó sin versión se borra.
      expect(d.removeFinal).toHaveBeenCalledTimes(step === "complete" ? 1 : 0);
    },
  );

  it("si otro intento lo relevó, borra solo lo suyo", async () => {
    const d = deps({ complete: async () => null });
    expect(await processUpload(d)).toBe("none");
    expect(d.removeFinal).toHaveBeenCalledOnce();
    expect(d.removeQuarantine).not.toHaveBeenCalled();
  });

  it("si falla después de crear la versión, no borra su paquete", async () => {
    const d = deps({
      complete: async () => {
        throw new Error("respuesta perdida");
      },
      retry: vi.fn(async () => null),
    });
    expect(await processUpload(d)).toBe("retry");
    expect(d.removeFinal).not.toHaveBeenCalled();
    expect(d.report).not.toHaveBeenCalled();
  });
});
