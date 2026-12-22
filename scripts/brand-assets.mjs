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
const LAGOON = "#0E5E5A";

// --- Geometría (viewBox de 32 de alto) ---
// Copia de src/lib/brand-mark.ts: tres piezas apiladas (la central delante y
// opaca) y «GLIVIK» en mayúsculas de trazo grueso.
const TILES = [
  { x: 14, y: 1.5, width: 14, height: 13, opacity: 0.55 },
  { x: 13, y: 17.5, width: 14, height: 13, opacity: 0.7 },
  { x: 3, y: 9, width: 15, height: 13.5, opacity: 1 },
];
const RADIUS = 3.6;
const STROKE = 4.2;
const LOGO_WIDTH = 130;
const wordmark = [
  "M55.66 10.34A8 8 0 1 0 58 16H51", // G
  "M66 6V24H76.5", // L
  "M82 6V26", // I
  "M87 6.8L94.5 21.5L102 6.8", // V
  "M108.5 6V26", // I
  "M115.5 6V26M127 7.2L117.5 16.5M120.3 13.8L127.5 25.2", // K
].join("");

function svg({ width, height = 32, body, title, bg }) {
  const rect = bg
    ? `<rect width="${width}" height="${height}" rx="${height * 0.22}" fill="${bg}"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}"><title>${title}</title>${rect}${body}</svg>\n`;
}

function mark({ tiles, word, withWord = false }) {
  const shapes = TILES.map(
    (t) =>
      `<rect x="${t.x}" y="${t.y}" width="${t.width}" height="${t.height}" rx="${RADIUS}" fill="${tiles}" fill-opacity="${t.opacity}"/>`,
  ).join("");
  const text = withWord
    ? `<path fill="none" stroke="${word}" stroke-width="${STROKE}" stroke-linejoin="miter" d="${wordmark}"/>`
    : "";
  return shapes + text;
}

// Icono de app: símbolo centrado sobre un cuadrado ink con esquinas redondeadas.
function appIcon(size = 32) {
  const inner = `<g transform="translate(${size * 0.2} ${size * 0.2}) scale(${(size * 0.6) / 32})">${mark({ tiles: SIGNAL })}</g>`;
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
    body: mark({ tiles: SIGNAL }),
    title: "Glivik",
  }),
  "logo-horizontal.svg": svg({
    width: LOGO_WIDTH,
    body: mark({ tiles: SIGNAL, word: PAPER, withWord: true }),
    title: "Glivik",
  }),
  // Sobre fondo claro, como en la cabecera de la web: piezas lagoon y letras
  // ink. Es el que usa la página de pago de Stripe (fondo «paper»).
  "logo-horizontal-light.svg": svg({
    width: LOGO_WIDTH,
    body: mark({ tiles: LAGOON, word: INK, withWord: true }),
    title: "Glivik",
  }),
  "logo-mono-dark.svg": svg({
    width: LOGO_WIDTH,
    body: mark({ tiles: INK, word: INK, withWord: true }),
    title: "Glivik",
  }),
  "logo-mono-light.svg": svg({
    width: LOGO_WIDTH,
    body: mark({ tiles: PAPER, word: PAPER, withWord: true }),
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
    const h = Math.round((size * 32) / LOGO_WIDTH);
    await writeFile(
      path.join(OUT, `logo-horizontal-${size}.png`),
      await render(files["logo-horizontal.svg"], size, h, INK),
    );
  }
  for (const size of [512, 1024]) {
    const h = Math.round((size * 32) / LOGO_WIDTH);
    await writeFile(
      path.join(OUT, `logo-horizontal-light-${size}.png`),
      await render(files["logo-horizontal-light.svg"], size, h),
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
