import { describe, expect, it } from "vitest";
import {
  DOWNLOAD_ERRORS,
  downloadErrorKey,
  downloadFilename,
} from "./download";
import { hasNewVersion } from "./versions";

describe("downloadFilename", () => {
  it("usa el slug, la versión y la extensión del paquete", () => {
    expect(downloadFilename("panel", "1.2.0", "u/a/paquete.ZIP")).toBe(
      "panel-v1.2.0.zip",
    );
    expect(downloadFilename("panel", "1.0.0", "u/a/index.html")).toBe(
      "panel-v1.0.0.html",
    );
    expect(downloadFilename("panel", "1.0.0", "u/a/sin-extension")).toBe(
      "panel-v1.0.0",
    );
  });
});

describe("downloadErrorKey", () => {
  it("traduce los códigos de la base de datos", () => {
    expect(downloadErrorKey("53400")).toBe("limite");
    expect(downloadErrorKey("42501")).toBe("acceso");
    expect(downloadErrorKey("P0002")).toBe("version");
    expect(downloadErrorKey("AR403")).toBe("licencia");
    expect(downloadErrorKey(undefined)).toBe("otro");
    expect(DOWNLOAD_ERRORS.limite).toContain("20 por hora");
  });
});

describe("hasNewVersion", () => {
  it("solo avisa si ya descargó una versión distinta", () => {
    expect(
      hasNewVersion({
        currentVersion: "1.1.0",
        lastDownloadedVersion: "1.0.0",
      }),
    ).toBe(true);
    expect(
      hasNewVersion({
        currentVersion: "1.1.0",
        lastDownloadedVersion: "1.1.0",
      }),
    ).toBe(false);
    expect(
      hasNewVersion({ currentVersion: "1.1.0", lastDownloadedVersion: null }),
    ).toBe(false);
    expect(
      hasNewVersion({ currentVersion: null, lastDownloadedVersion: "1.0.0" }),
    ).toBe(false);
  });
});
