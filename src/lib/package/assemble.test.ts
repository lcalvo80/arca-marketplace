import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { inspectZip } from "@/lib/upload/zip";
import { readZipEntries, readZipEntry } from "@/lib/upload/zip";
import { assemblePackage } from "./assemble";
import { manifestSchema } from "./manifest";
import { TEMPLATE_FILES, templateZip } from "./template";
import { createZip } from "./zip-writer";

const PRODUCT = "11111111-1111-4111-8111-111111111111";
const enc = (s: string) => new TextEncoder().encode(s);
const sha = (d: Uint8Array) => createHash("sha256").update(d).digest("hex");

function zipOf(files: Record<string, string>) {
  return createZip(
    Object.entries(files).map(([name, text]) => ({ name, data: enc(text) })),
  );
}

const VALID = {
  "artifact.html": "<!doctype html><title>x</title><p>hola</p>",
  "INSTALL.md": "# Instalar",
  "PROMPT.md": "# Prompt",
  "LICENSE.md": "# Licencia",
  "TESTS.md": "# Pruebas",
};

const run = (files: Record<string, string>) =>
  assemblePackage({
    bytes: zipOf(files),
    productId: PRODUCT,
    version: "1.0.0",
    license: "personal",
  });

const codes = (r: ReturnType<typeof run>) => r.findings.map((f) => f.code);

describe("createZip", () => {
  it("es reproducible y legible por el inspector", () => {
    const a = zipOf(VALID);
    const b = zipOf({ ...VALID });
    expect(sha(a)).toBe(sha(b));
    expect(inspectZip(a).filter((f) => f.severity === "block")).toEqual([]);
    const entries = readZipEntries(a)!;
    expect(entries.map((e) => e.name)).toEqual(Object.keys(VALID).sort());
    const html = entries.find((e) => e.name === "artifact.html")!;
    expect(new TextDecoder().decode(readZipEntry(a, html, html.size)!)).toBe(
      VALID["artifact.html"],
    );
  });
});

describe("assemblePackage (PKG-01, PKG-02)", () => {
  it("un paquete conforme genera manifiesto y ZIP final con huellas", () => {
    const r = run(VALID);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(manifestSchema.safeParse(r.manifest).success).toBe(true);
    expect(r.manifest.productId).toBe(PRODUCT);
    expect(r.manifest.licenseId).toBe("glivik-personal-v1");
    expect(r.manifest.compatibility).toEqual([]);
    expect(r.manifest.files.map((f) => f.path)).toEqual(
      Object.keys(VALID).sort(),
    );
    expect(r.manifest.files[0].sha256).toBe(sha(enc(VALID["INSTALL.md"])));
    expect(r.sha256).toBe(sha(r.zip));
    const names = readZipEntries(r.zip)!.map((e) => e.name);
    expect(names).toContain("manifest.json");
    expect(codes(r)).toContain("manifest-missing");
  });

  it("devuelve el texto de PROMPT.md y TESTS.md para la guía (LIB-03)", () => {
    const r = run({
      ...VALID,
      "PROMPT.md": "\uFEFF  Reconstruye el artefacto.\n",
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.docs).toEqual({
      prompt: "Reconstruye el artefacto.",
      tests: "# Pruebas",
    });
  });

  it("sin INSTALL.md o con un punto de entrada alterado, no se acepta", () => {
    const rest: Record<string, string> = { ...VALID };
    delete rest["INSTALL.md"];
    expect(codes(run(rest))).toContain("pkg-missing");
    const r = run({
      ...VALID,
      "manifest.json": JSON.stringify({
        schemaVersion: 1,
        entrypoint: "app.html",
      }),
    });
    expect(r.ok).toBe(false);
    expect(codes(r)).toContain("pkg-entrypoint");
  });

  it("quita la carpeta común y la basura del sistema", () => {
    const files: Record<string, string> = {};
    for (const [k, v] of Object.entries(VALID)) files[`mi-paquete/${k}`] = v;
    files["__MACOSX/mi-paquete/._artifact.html"] = "x";
    const r = run(files);
    expect(r.ok).toBe(true);
    expect(codes(r)).toContain("pkg-junk");
  });

  it("rechaza esquema desconocido, tipo no admitido y campos sensibles", () => {
    expect(
      codes(run({ ...VALID, "manifest.json": '{"schemaVersion":2}' })),
    ).toContain("manifest-schema");
    expect(
      codes(
        run({
          ...VALID,
          "manifest.json": '{"schemaVersion":1,"type":"react"}',
        }),
      ),
    ).toContain("manifest-schema");
    expect(
      codes(
        run({
          ...VALID,
          "manifest.json": '{"schemaVersion":1,"requirements":[],"apiKey":"x"}',
        }),
      ),
    ).toContain("manifest-sensitive");
    expect(codes(run({ ...VALID, "manifest.json": "{no es json" }))).toContain(
      "manifest-json",
    );
  });

  it("compara files del autor con el contenido real", () => {
    const good = {
      schemaVersion: 1,
      files: Object.entries(VALID).map(([path, t]) => ({
        path,
        size: enc(t).byteLength,
        sha256: sha(enc(t)),
      })),
    };
    expect(run({ ...VALID, "manifest.json": JSON.stringify(good) }).ok).toBe(
      true,
    );
    const bad = structuredClone(good);
    bad.files[0].sha256 = "0".repeat(64);
    expect(
      codes(run({ ...VALID, "manifest.json": JSON.stringify(bad) })),
    ).toContain("manifest-hash");
    const dup = { ...good, files: [...good.files, good.files[0]] };
    expect(
      codes(run({ ...VALID, "manifest.json": JSON.stringify(dup) })),
    ).toContain("manifest-files-repeated");
  });

  it("usa lo que declara el autor y avisa de lo que asigna Glivik", () => {
    const r = run({
      ...VALID,
      "manifest.json": JSON.stringify({
        schemaVersion: 1,
        productId: "otro",
        version: "9.9.9",
        locales: ["es", "en"],
        compatibility: [{ client: "web" }],
        dependencies: [{ name: "chart.js", version: "4.4.0", license: "MIT" }],
      }),
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.manifest.productId).toBe(PRODUCT);
    expect(r.manifest.version).toBe("1.0.0");
    expect(r.manifest.locales).toEqual(["es", "en"]);
    expect(r.manifest.compatibility).toEqual([]);
    expect(r.manifest.dependencies).toHaveLength(1);
    expect(codes(r)).toEqual(
      expect.arrayContaining([
        "manifest-assigned",
        "manifest-version",
        "manifest-compatibility",
      ]),
    );
  });

  it("detecta rutas repetidas que solo cambian en mayúsculas", () => {
    expect(
      codes(run({ ...VALID, "assets/a.png": "1", "assets/A.png": "2" })),
    ).toContain("pkg-duplicate");
  });
});

describe("dependencias (PKG-05)", () => {
  const WITH_CDN = {
    ...VALID,
    "artifact.html":
      '<!doctype html><script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1"></script>',
  };

  it("una biblioteca de un CDN sin declarar bloquea la subida", () => {
    const r = run(WITH_CDN);
    expect(r.ok).toBe(false);
    expect(codes(r)).toContain("pkg-undeclared-dependency");
  });

  it("declarada en manifest.json, se acepta y pasa al manifiesto final", () => {
    const r = run({
      ...WITH_CDN,
      "manifest.json": JSON.stringify({
        schemaVersion: 1,
        dependencies: [
          {
            name: "chart.js",
            version: "4.4.1",
            license: "MIT",
            source: "https://cdn.jsdelivr.net/npm/chart.js@4.4.1",
          },
        ],
      }),
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.manifest.dependencies.map((d) => d.name)).toEqual(["chart.js"]);
  });
});

describe("reproducibilidad (PKG-02)", () => {
  it("volver a montar el ZIP final da exactamente el mismo ZIP", () => {
    const first = run(VALID);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const again = assemblePackage({
      bytes: first.zip,
      productId: PRODUCT,
      version: "1.0.0",
      license: "personal",
    });
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.sha256).toBe(first.sha256);
    expect(sha(first.zip)).toBe(first.sha256);
  });

  it("si se toca un archivo después de montarlo, el manifiesto lo delata", () => {
    const first = run(VALID);
    if (!first.ok) throw new Error("debería montarse");
    const entries = readZipEntries(first.zip)!;
    const files = entries.map((e) => ({
      name: e.name,
      data:
        e.name === "artifact.html"
          ? enc("<!doctype html><p>cambiado</p>")
          : readZipEntry(first.zip, e, e.size)!,
    }));
    const tampered = assemblePackage({
      bytes: createZip(files),
      productId: PRODUCT,
      version: "1.0.0",
      license: "personal",
    });
    expect(tampered.ok).toBe(false);
    expect(codes(tampered)).toContain("manifest-hash");
  });
});

describe("plantilla (PKG-06)", () => {
  it("la plantilla descargable es un paquete válido", () => {
    const r = assemblePackage({
      bytes: templateZip(),
      productId: PRODUCT,
      version: "1.0.0",
      license: "commercial",
    });
    expect(r.ok).toBe(true);
    expect(Object.keys(TEMPLATE_FILES)).toContain("PROMPT.md");
  });
});
