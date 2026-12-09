/**
 * PKG-05: bibliotecas que el paquete carga desde un CDN. Cada una tiene que
 * estar declarada en las dependencias del manifiesto (nombre, versión y
 * licencia); si no, la subida se rechaza hasta corregirlo.
 */

export type LibraryReference = { name: string; host: string };

const TEXT_FILE = /\.(html?|m?js|jsx|tsx|css)$/i;

/** Paquete npm: «nombre» o «@ámbito/nombre». */
const PKG = String.raw`(@[a-z0-9][\w.-]*\/[a-z0-9][\w.-]*|[a-z0-9][\w.-]*)`;

const PATTERNS: { host: string; re: RegExp; fixed?: string }[] = [
  {
    host: "cdn.jsdelivr.net",
    re: new RegExp(String.raw`cdn\.jsdelivr\.net\/npm\/${PKG}`, "gi"),
  },
  { host: "unpkg.com", re: new RegExp(String.raw`unpkg\.com\/${PKG}`, "gi") },
  {
    host: "esm.sh",
    re: new RegExp(String.raw`esm\.sh\/(?:v\d+\/)?${PKG}`, "gi"),
  },
  {
    host: "cdn.skypack.dev",
    re: new RegExp(String.raw`cdn\.skypack\.dev\/${PKG}`, "gi"),
  },
  {
    host: "ga.jspm.io",
    re: new RegExp(String.raw`ga\.jspm\.io\/npm:${PKG}`, "gi"),
  },
  {
    host: "cdnjs.cloudflare.com",
    re: /cdnjs\.cloudflare\.com\/ajax\/libs\/([a-z0-9][\w.-]*)\//gi,
  },
  {
    host: "ajax.googleapis.com",
    re: /ajax\.googleapis\.com\/ajax\/libs\/([a-z0-9][\w.-]*)\//gi,
  },
  { host: "code.jquery.com", re: /code\.jquery\.com\/(jquery)[-.]/gi },
  {
    host: "cdn.tailwindcss.com",
    re: /cdn\.tailwindcss\.com/gi,
    fixed: "tailwindcss",
  },
];

/** Quita la versión pegada al nombre: «react@18.2.0» → «react». */
function bareName(name: string): string {
  const at = name.indexOf("@", name.startsWith("@") ? 1 : 0);
  return (at > 0 ? name.slice(0, at) : name).toLowerCase();
}

export function findLibraryReferences(text: string): LibraryReference[] {
  const found = new Map<string, LibraryReference>();
  for (const { host, re, fixed } of PATTERNS) {
    for (const m of text.matchAll(re)) {
      const name = fixed ?? bareName(m[1] ?? "");
      if (name && !found.has(name)) found.set(name, { name, host });
    }
  }
  return [...found.values()];
}

export function isLibraryCandidate(path: string): boolean {
  return TEXT_FILE.test(path);
}

/** Referencias a bibliotecas que no figuran entre las dependencias declaradas. */
export function undeclaredLibraries(
  files: Iterable<[path: string, text: string]>,
  declared: readonly { name: string }[],
): (LibraryReference & { path: string })[] {
  const names = new Set(declared.map((d) => bareName(d.name)));
  const out = new Map<string, LibraryReference & { path: string }>();
  for (const [path, text] of files) {
    if (!isLibraryCandidate(path)) continue;
    for (const ref of findLibraryReferences(text)) {
      if (!names.has(ref.name) && !out.has(ref.name))
        out.set(ref.name, { ...ref, path });
    }
  }
  return [...out.values()];
}
