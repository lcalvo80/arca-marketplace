// Genera todos los assets de marca desde una única definición del logo.
// Uso: pnpm brand:assets  (necesita Chromium de Playwright para los PNG).
// Variable opcional PW_CHROMIUM_PATH para usar un Chromium ya instalado.
import { chromium } from "@playwright/test";
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = "public/brand";
const APP = "src/app";
const INK = "#0B0B0F";
const PAPER = "#FAFAF7";
const SIGNAL = "#C8F25A";

// --- Geometría (viewBox de 32 de alto) ---
// «G» geométrica (arco de 315° y barra hacia dentro) y una chispa de 4 puntas
// encima, como el punto de una «i».
const STROKE = 3.2;
const symbolStrokes = "M21.66 14.34A8 8 0 1 0 24 20H17";
const spark =
  "M16 1.2 17.15 4.35 20.3 5.5 17.15 6.65 16 9.8 14.85 6.65 11.7 5.5 14.85 4.35Z";
// «glivik» en minúsculas, geométrico y con el mismo trazo que el símbolo.
const wordmark = [
  "M56 19a7 7 0 1 1-14 0 7 7 0 0 1 14 0M56 12v13a4 4 0 0 1-4 4h-6", // g
  "M63 4v22", // l
  "M70 12v14M70 5.6v1.2", // i (punto: trazo muy corto con extremos redondos)
  "M77 12l6 14 6-14", // v
  "M96 12v14M96 5.6v1.2", // i
  "M103 4v22M112 12l-9 8M106.6 16.8 112 26", // k
].join("");

function svg({ width, height = 32, body, title, bg }) {
  const rect = bg
    ? `<rect width="${width}" height="${height}" rx="${height * 0.22}" fill="${bg}"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}"><title>${title}</title>${rect}${body}</svg>\n`;
}

function mark({ stroke, sparkFill, withWord = false }) {
  const d = withWord ? symbolStrokes + wordmark : symbolStrokes;
  return `<path fill="none" stroke="${stroke}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/><path fill="${sparkFill}" d="${spark}"/>`;
}

// Icono de app: símbolo centrado sobre un cuadrado ink con esquinas redondeadas.
function appIcon(size = 32) {
  const inner = `<g transform="translate(${size * 0.2} ${size * 0.2}) scale(${(size * 0.6) / 32})">${mark({ stroke: PAPER, sparkFill: SIGNAL })}</g>`;
  return svg({
    width: size,
    height: size,
    body: inner,
    title: "Glivik",
    bg: INK,
  });
}

const files = {
  "logo-symbol.svg": svg({
    width: 32,
    body: mark({ stroke: PAPER, sparkFill: SIGNAL }),
    title: "Glivik",
  }),
  "logo-horizontal.svg": svg({
    width: 116,
    body: mark({ stroke: PAPER, sparkFill: SIGNAL, withWord: true }),
    title: "Glivik",
  }),
  "logo-mono-dark.svg": svg({
    width: 116,
    body: mark({ stroke: INK, sparkFill: INK, withWord: true }),
    title: "Glivik",
  }),
  "logo-mono-light.svg": svg({
    width: 116,
    body: mark({ stroke: PAPER, sparkFill: PAPER, withWord: true }),
    title: "Glivik",
  }),
  "icon.svg": appIcon(32),
  "avatar.svg": appIcon(32),
  // Grano muy sutil para el degradado del hero.
  "grain.svg": `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .07 0"/></filter><rect width="200" height="200" filter="url(#n)"/></svg>\n`,
};

// ICO con imágenes PNG embebidas (formato admitido por todos los navegadores actuales).
function buildIco(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...pngs.map((p) => p.data)]);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    await writeFile(path.join(OUT, name), content);
  }

  const browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  );
  const page = await browser.newPage();
  async function render(svgText, width, height, background = "transparent") {
    await page.setViewportSize({ width, height });
    await page.setContent(
      `<html><body style="margin:0;background:${background}">${svgText.replace("<svg ", `<svg width="${width}" height="${height}" `)}</body></html>`,
    );
    return page
      .locator("svg")
      .screenshot({ omitBackground: background === "transparent" });
  }

  for (const size of [512, 1024, 2048]) {
    await writeFile(
      path.join(OUT, `logo-symbol-${size}.png`),
      await render(files["logo-symbol.svg"], size, size, INK),
    );
    const h = Math.round((size * 32) / 116);
    await writeFile(
      path.join(OUT, `logo-horizontal-${size}.png`),
      await render(files["logo-horizontal.svg"], size, h, INK),
    );
  }
  for (const size of [192, 512]) {
    await writeFile(
      path.join(OUT, `icon-${size}.png`),
      await render(files["icon.svg"], size, size),
    );
  }
  await writeFile(
    path.join(OUT, "apple-touch-icon.png"),
    await render(appIcon(180).replace(/rx="[^"]+"/, 'rx="0"'), 180, 180),
  );
  await writeFile(
    path.join(OUT, "avatar-400.png"),
    await render(files["avatar.svg"].replace(/rx="[^"]+"/, 'rx="0"'), 400, 400),
  );
  const ico = buildIco(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({
        size,
        data: await render(files["icon.svg"], size, size),
      })),
    ),
  );
  await writeFile(path.join(OUT, "favicon.ico"), ico);
  await browser.close();

  // Convenciones de Next.js para iconos en src/app.
  await copyFile(path.join(OUT, "favicon.ico"), path.join(APP, "favicon.ico"));
  await copyFile(path.join(OUT, "icon.svg"), path.join(APP, "icon.svg"));
  await copyFile(
    path.join(OUT, "apple-touch-icon.png"),
    path.join(APP, "apple-icon.png"),
  );
  console.log("Assets de marca generados en", OUT);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
