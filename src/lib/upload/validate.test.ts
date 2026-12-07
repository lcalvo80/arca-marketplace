import { describe, expect, it } from "vitest";
import { hasBlocking } from "./findings";
import { PACKAGE_MAX_BYTES } from "./limits";
import { buildZip } from "./test-zip";
import {
  sniffMedia,
  validateDemo,
  validateMedia,
  validatePackage,
} from "./validate";

const text = (s: string) => new TextEncoder().encode(s);

describe("validatePackage", () => {
  it("acepta HTML, JSX, TSX y zip reales", () => {
    expect(
      validatePackage("app.html", text("<!doctype html><p>Hola</p>")),
    ).toMatchObject({ ok: true, kind: "html" });
    expect(
      validatePackage("App.jsx", text("export default () => <div/>")),
    ).toMatchObject({ ok: true, kind: "jsx" });
    expect(
      validatePackage("App.tsx", text("export const A = 1")),
    ).toMatchObject({ ok: true, kind: "tsx" });
    const zip = buildZip([{ name: "index.html", data: "<p>x</p>" }]);
    expect(validatePackage("pack.zip", zip)).toMatchObject({
      ok: true,
      kind: "zip",
    });
  });

  it("rechaza extensiones, contenido falso, vacíos y tamaños excesivos", () => {
    expect(validatePackage("virus.exe", text("MZ"))).toMatchObject({
      ok: false,
    });
    expect(
      validatePackage("falso.zip", text("<p>no soy zip</p>")),
    ).toMatchObject({ ok: false });
    expect(
      validatePackage("binario.html", new Uint8Array([0x89, 0x50, 0, 1])),
    ).toMatchObject({ ok: false });
    expect(validatePackage("texto.html", text("solo texto"))).toMatchObject({
      ok: false,
    });
    expect(validatePackage("vacio.html", new Uint8Array())).toMatchObject({
      ok: false,
    });
    expect(
      validatePackage("grande.html", new Uint8Array(PACKAGE_MAX_BYTES + 1)),
    ).toMatchObject({ ok: false });
  });

  it("acepta con aviso lo sospechoso y rechaza el zip peligroso", () => {
    const sospechoso = validatePackage(
      "a.html",
      text("<script>eval(x)</script>"),
    );
    expect(sospechoso.ok).toBe(true);
    expect(hasBlocking(sospechoso.findings)).toBe(false);
    expect(sospechoso.findings.map((f) => f.code)).toEqual(["dynamic-eval"]);
    const peligroso = validatePackage(
      "p.zip",
      buildZip([{ name: "../x.html", data: "<p>" }]),
    );
    expect(peligroso.ok).toBe(false);
  });
});

describe("validateDemo", () => {
  it("solo acepta HTML de hasta 5 MB", () => {
    expect(validateDemo(text("<main>demo</main>"))).toMatchObject({ ok: true });
    expect(validateDemo(text("hola"))).toMatchObject({ ok: false });
    expect(validateDemo(new Uint8Array())).toMatchObject({ ok: false });
    expect(
      validateDemo(new Uint8Array(5 * 1024 * 1024 + 1).fill(60)),
    ).toMatchObject({ ok: false });
  });
});

describe("sniffMedia y validateMedia", () => {
  const png = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
  ]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const webp = text("RIFF\0\0\0\0WEBPVP8 ");
  const gif = text("GIF89a\0\0\0\0\0\0");
  const avif = text("\0\0\0\x20ftypavif");
  const mp4 = text("\0\0\0\x20ftypisom");
  const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);

  it("reconoce cada formato por su firma", () => {
    expect([png, jpg, webp, gif, avif, mp4, webm].map(sniffMedia)).toEqual([
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
      "image/avif",
      "video/mp4",
      "video/webm",
    ]);
    expect(sniffMedia(text("<svg onload=alert(1)>"))).toBeNull();
  });

  it("el vídeo solo se acepta donde se permite", () => {
    expect(validateMedia(mp4, false)).toMatchObject({ ok: false });
    expect(validateMedia(mp4, true)).toMatchObject({
      ok: true,
      kind: "video/mp4",
    });
    expect(validateMedia(png, false)).toMatchObject({
      ok: true,
      kind: "image/png",
    });
    expect(
      validateMedia(new Uint8Array(10 * 1024 * 1024 + 1), true),
    ).toMatchObject({ ok: false });
  });
});
