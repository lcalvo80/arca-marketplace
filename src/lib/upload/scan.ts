import type { Finding } from "./findings";

/**
 * Análisis estático del código de un artefacto (HTML, JS, JSX, TSX…).
 * No ejecuta nada: busca patrones típicos de minería, ofuscación, robo de datos
 * y dominios sospechosos. Lo que encuentra se marca para revisión manual; no
 * sustituye la revisión del admin ni el aislamiento de la vista previa.
 */

type Rule = {
  code: string;
  message: string;
  test: (text: string) => boolean;
};

const MINER_PATTERNS = [
  /coinhive/i,
  /coin-hive/i,
  /cryptonight/i,
  /crypto-?loot/i,
  /webminepool/i,
  /minero\.cc/i,
  /jsecoin/i,
  /stratum\+(tcp|ssl):\/\//i,
  /\bCoinImp\b/i,
  /deepMiner/i,
];

// Canales típicos de exfiltración: basta con que aparezcan en el código.
const EXFILTRATION_MARKERS = [
  "discord.com/api/webhooks/",
  "discordapp.com/api/webhooks/",
  "api.telegram.org/bot",
];

const SUSPICIOUS_HOST_PATTERNS = [
  // Direcciones IP en vez de dominios.
  /https?:\/\/(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?(?:[/"'`?#\s]|$)/i,
  // Red Tor.
  /https?:\/\/[a-z2-7]{16,56}\.onion\b/i,
  // Acortadores: ocultan el destino real.
  /https?:\/\/(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|rb\.gy|shorturl\.at)\//i,
  // Código en crudo servido desde pastebins.
  /https?:\/\/(?:pastebin\.com\/raw|paste\.ee\/r|hastebin\.com\/raw)\//i,
  /https?:\/\/[^/\s"'`]*(?:ngrok\.io|ngrok-free\.app|requestbin|webhook\.site|pipedream\.net)\b/i,
];

const RULES: readonly Rule[] = [
  {
    code: "miner",
    message: "Contiene referencias a minería de criptomonedas.",
    test: (t) => MINER_PATTERNS.some((p) => p.test(t)),
  },
  {
    code: "suspicious-host",
    message:
      "Enlaza a direcciones IP, Tor, acortadores, pastebins o servicios usados para sacar datos.",
    test: (t) => {
      const lower = t.toLowerCase();
      return (
        EXFILTRATION_MARKERS.some((m) => lower.includes(m)) ||
        SUSPICIOUS_HOST_PATTERNS.some((p) => p.test(t))
      );
    },
  },
  {
    code: "dynamic-eval",
    message:
      "Ejecuta código generado al vuelo (eval, new Function o setTimeout con texto).",
    test: (t) =>
      /\beval\s*\(/.test(t) ||
      /\bnew\s+Function\s*\(/.test(t) ||
      /\bset(?:Timeout|Interval)\s*\(\s*["'`]/.test(t),
  },
  {
    code: "encoded-payload",
    message:
      "Contiene bloques largos codificados (base64, hexadecimal o escapes) que ocultan su contenido.",
    test: (t) =>
      /\batob\s*\(\s*["'`][A-Za-z0-9+/=]{200,}/.test(t) ||
      /(?:\\x[0-9a-fA-F]{2}){60,}/.test(t) ||
      /(?:\\u[0-9a-fA-F]{4}){60,}/.test(t) ||
      /String\.fromCharCode\s*\((?:\s*\d+\s*,){40,}/.test(t),
  },
  {
    code: "obfuscated",
    message: "Parece código ofuscado a propósito.",
    test: (t) =>
      // Identificadores típicos de ofuscadores automáticos (_0x1a2b…).
      (t.match(/\b_0x[0-9a-f]{4,}\b/gi)?.length ?? 0) >= 20 ||
      /\bwindow\s*\[\s*["'`]\\x/.test(t),
  },
  {
    code: "credential-capture",
    message: "Pide contraseñas o datos de tarjeta.",
    test: (t) =>
      /<input[^>]+type\s*=\s*["']?password/i.test(t) ||
      /autocomplete\s*=\s*["']?cc-(?:number|csc)/i.test(t),
  },
  {
    code: "wasm",
    message: "Carga WebAssembly (habitual en mineros; revisar su uso).",
    test: (t) => /WebAssembly\s*\.\s*(?:instantiate|compile)/.test(t),
  },
  {
    code: "storage-exfiltration",
    message: "Lee cookies o almacenamiento y hace peticiones de red.",
    test: (t) =>
      /document\s*\.\s*cookie|localStorage|sessionStorage|indexedDB/.test(t) &&
      /\bfetch\s*\(|XMLHttpRequest|navigator\s*\.\s*sendBeacon|new\s+WebSocket/.test(
        t,
      ),
  },
];

export function scanText(text: string, file?: string): Finding[] {
  const findings: Finding[] = [];
  for (const rule of RULES) {
    if (rule.test(text)) {
      findings.push({
        code: rule.code,
        severity: "warn",
        message: rule.message,
        ...(file ? { file } : {}),
      });
    }
  }
  return findings;
}

/** ¿Es texto UTF-8 válido sin bytes nulos? (un HTML o JS de verdad lo es). */
export function decodeText(bytes: Uint8Array): string | null {
  if (bytes.includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}
