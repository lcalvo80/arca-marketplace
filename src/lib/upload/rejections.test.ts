import { describe, expect, it } from "vitest";
import type { Finding } from "./findings";
import { MAX_STORED_FINDINGS, rejectionArgs, sha256Hex } from "./rejections";

const bytes = new TextEncoder().encode("hola");

describe("rejectionArgs (C38)", () => {
  it("guarda la huella SHA-256, el tamaño, el paso y los avisos", () => {
    const findings: Finding[] = [
      {
        code: "pkg-missing-file",
        severity: "block",
        message: "Falta TESTS.md en la raíz del paquete.",
        file: "TESTS.md",
        params: { file: "TESTS.md" },
      },
    ];
    const args = rejectionArgs({
      artifactId: "a1",
      fileName: " sin-tests.zip ",
      bytes,
      stage: "montaje",
      findings,
    });
    expect(args).toEqual({
      target: "a1",
      file_name: "sin-tests.zip",
      file_size: 4,
      sha256:
        "b221d9dbb083a7f33428d7c2a3c3198ae925614d70210e28716ccaa7cd4ddb79",
      stage: "montaje",
      findings,
    });
  });

  it("recorta el nombre y la lista de avisos, y no guarda campos de más", () => {
    const many = Array.from({ length: 80 }, (_, i) => ({
      code: `c${i}`,
      severity: "block" as const,
      message: "x",
      extra: "no se guarda",
    }));
    const args = rejectionArgs({
      artifactId: "a1",
      fileName: `${"n".repeat(300)}.zip`,
      bytes,
      stage: "validacion",
      findings: many,
    });
    expect(args.file_name).toHaveLength(255);
    expect(args.findings).toHaveLength(MAX_STORED_FINDINGS);
    expect(args.findings[0]).toEqual({
      code: "c0",
      severity: "block",
      message: "x",
    });
  });

  it("da un nombre si el archivo llega sin él", () => {
    const args = rejectionArgs({
      artifactId: "a1",
      fileName: "  ",
      bytes,
      stage: "formato",
      findings: [],
    });
    expect(args.file_name).toBe("paquete");
  });

  it("calcula la huella del contenido", () => {
    expect(sha256Hex(new Uint8Array())).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });
});
