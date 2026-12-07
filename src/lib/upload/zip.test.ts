import { describe, expect, it } from "vitest";
import { buildZip } from "./test-zip";
import { inspectZip, isUnsafeZipPath, readZipEntries } from "./zip";

const codes = (bytes: Uint8Array) =>
  inspectZip(bytes).map((f) => `${f.severity}:${f.code}`);

describe("readZipEntries", () => {
  it("lee el índice de un zip normal", () => {
    const zip = buildZip([
      { name: "index.html", data: "<h1>Hola</h1>" },
      { name: "js/app.js", data: "console.log(1)".repeat(50), deflate: true },
    ]);
    expect(readZipEntries(zip)?.map((e) => e.name)).toEqual([
      "index.html",
      "js/app.js",
    ]);
  });

  it("devuelve null si no es un zip", () => {
    expect(readZipEntries(new TextEncoder().encode("hola"))).toBeNull();
  });
});

describe("isUnsafeZipPath", () => {
  it.each(["../x", "a/../../x", "/etc/passwd", "C:/x", "a\\b", "", "a\0b"])(
    "rechaza %j",
    (p) => {
      expect(isUnsafeZipPath(p)).toBe(true);
    },
  );
  it.each(["index.html", "a/b/c.js", "a..b/c.js"])("acepta %j", (p) => {
    expect(isUnsafeZipPath(p)).toBe(false);
  });
});

describe("inspectZip", () => {
  it("un paquete limpio no tiene hallazgos", () => {
    const zip = buildZip([
      { name: "index.html", data: "<main>Hola</main>", deflate: true },
    ]);
    expect(inspectZip(zip)).toEqual([]);
  });

  it("bloquea zip slip, enlaces simbólicos, cifrado y ejecutables", () => {
    const zip = buildZip([
      { name: "../../evil.html", data: "x" },
      { name: "link", data: "/etc/passwd", symlink: true },
      { name: "secreto.html", data: "x", encrypted: true },
      { name: "setup.exe", data: "MZ" },
    ]);
    expect(codes(zip)).toEqual(
      expect.arrayContaining([
        "block:zip-slip",
        "block:zip-symlink",
        "block:zip-encrypted",
        "block:zip-executable",
      ]),
    );
  });

  it("bloquea una bomba zip por proporción", () => {
    const zip = buildZip([
      { name: "a.txt", data: new Uint8Array(3 * 1024 * 1024), deflate: true },
    ]);
    expect(codes(zip)).toContain("block:zip-bomb");
  });

  it("bloquea un zip que declara más de 100 MB descomprimido", () => {
    const zip = buildZip([
      { name: "a.bin", data: "x", declaredSize: 101 * 1024 * 1024 },
    ]);
    expect(codes(zip)).toContain("block:zip-bomb");
  });

  it("bloquea un archivo que miente sobre su tamaño", () => {
    const zip = buildZip([
      {
        name: "index.html",
        data: "<p>".repeat(500),
        deflate: true,
        declaredSize: 10,
      },
    ]);
    expect(codes(zip)).toContain("block:zip-corrupt-entry");
  });

  it("analiza el código de dentro y avisa de anidados y falta de entrada", () => {
    const zip = buildZip([
      {
        name: "lib/miner.js",
        data: "new CoinHive.Anonymous('x')",
        deflate: true,
      },
      { name: "otro.zip", data: "PK" },
    ]);
    expect(codes(zip)).toEqual(
      expect.arrayContaining([
        "warn:miner",
        "warn:zip-nested",
        "warn:zip-no-entry",
      ]),
    );
  });

  it("bloquea un zip dañado", () => {
    const zip = buildZip([{ name: "index.html", data: "<p>x</p>" }]).subarray(
      0,
      40,
    );
    expect(codes(zip)).toEqual(["block:zip-invalid"]);
  });
});
