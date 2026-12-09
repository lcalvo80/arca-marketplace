import { describe, expect, it } from "vitest";
import { findLibraryReferences, undeclaredLibraries } from "./dependencies";

describe("bibliotecas cargadas desde un CDN (PKG-05)", () => {
  it("reconoce los CDN habituales y quita la versión", () => {
    const html = `
      <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
      <script src="https://unpkg.com/@popperjs/core@2"></script>
      <script type="module">import confetti from "https://esm.sh/canvas-confetti@1.9.2";</script>
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css">
      <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
      <script src="https://cdn.tailwindcss.com"></script>`;
    expect(findLibraryReferences(html).map((r) => r.name)).toEqual([
      "chart.js",
      "@popperjs/core",
      "canvas-confetti",
      "animate.css",
      "jquery",
      "tailwindcss",
    ]);
  });

  it("solo avisa de lo que no está declarado, sin distinguir mayúsculas", () => {
    const files: [string, string][] = [
      [
        "artifact.html",
        '<script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>',
      ],
      ["assets/app.js", 'import x from "https://esm.sh/lodash-es@4.17.21";'],
      ["README.md", "https://unpkg.com/ignorado"],
    ];
    const missing = undeclaredLibraries(files, [{ name: "React" }]);
    expect(missing).toEqual([
      { name: "lodash-es", host: "esm.sh", path: "assets/app.js" },
    ]);
  });

  it("un paquete sin CDN no tiene nada que declarar", () => {
    expect(findLibraryReferences("<p>hola</p>")).toEqual([]);
  });
});
