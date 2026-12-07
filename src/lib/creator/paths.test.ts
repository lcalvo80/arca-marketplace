import { describe, expect, it } from "vitest";
import { isOwnPath, isUuid, safeFileName, uploadPath } from "./paths";

const U = "11111111-1111-4111-8111-111111111111";
const A = "22222222-2222-4222-8222-222222222222";

describe("safeFileName", () => {
  it.each([
    ["Mi Artefacto Ñ.HTML", "mi-artefacto-n.html"],
    ["../../etc/passwd", "passwd"],
    ["C:\\fotos\\portada final.PNG", "portada-final.png"],
    [".env", "env"],
    ["", "archivo"],
  ])("%j → %j", (input, out) => {
    expect(safeFileName(input)).toBe(out);
  });
});

describe("uploadPath e isOwnPath", () => {
  it("construye rutas dentro de la carpeta del usuario y del artefacto", () => {
    expect(
      uploadPath({
        userId: U,
        artifactId: A,
        purpose: "package",
        fileName: "App.zip",
        stamp: 7,
      }),
    ).toBe(`${U}/${A}/package/7-app.zip`);
    expect(
      uploadPath({
        userId: U,
        artifactId: A,
        purpose: "cover",
        fileName: "x.png",
        stamp: 5,
      }),
    ).toBe(`${U}/${A}/media/5-x.png`);
    expect(() =>
      uploadPath({
        userId: "x",
        artifactId: A,
        purpose: "demo",
        fileName: "d.html",
      }),
    ).toThrow();
  });

  it("solo acepta rutas propias del tipo esperado", () => {
    expect(isOwnPath(`${U}/${A}/demo/1-d.html`, U, A, "demo")).toBe(true);
    expect(isOwnPath(`${U}/${A}/media/1-d.html`, U, A, "demo")).toBe(false);
    expect(isOwnPath(`${U}/otro/demo/1-d.html`, U, A, "demo")).toBe(false);
    expect(isOwnPath(`${U}/${A}/demo/x/../../y`, U, A, "demo")).toBe(false);
    expect(isUuid(U)).toBe(true);
  });
});
