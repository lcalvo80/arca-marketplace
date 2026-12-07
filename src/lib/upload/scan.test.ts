import { describe, expect, it } from "vitest";
import { decodeText, scanText } from "./scan";

const codes = (text: string) => scanText(text).map((f) => f.code);

describe("scanText", () => {
  it("un artefacto normal no tiene hallazgos", () => {
    expect(
      codes(`<!doctype html><script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
      <script>const data = JSON.parse(localStorage.getItem("tareas") ?? "[]");</script>`),
    ).toEqual([]);
  });

  it.each([
    ["miner", "var m = new CoinHive.Anonymous('key'); m.start();"],
    ["miner", "connect('stratum+tcp://pool.example:3333')"],
    ["suspicious-host", "fetch('http://185.23.10.4/collect')"],
    ["suspicious-host", "location = 'https://bit.ly/abc'"],
    ["suspicious-host", "fetch('https://discord.com/api/webhooks/1/x')"],
    [
      "suspicious-host",
      "fetch(`https://api.telegram.org/bot${t}/sendMessage`)",
    ],
    ["dynamic-eval", "eval(code)"],
    ["dynamic-eval", "const f = new Function('a', body)"],
    ["dynamic-eval", "setTimeout('alert(1)', 10)"],
    ["encoded-payload", `atob("${"QUJD".repeat(60)}")`],
    ["encoded-payload", "'" + "\\x41".repeat(70) + "'"],
    [
      "obfuscated",
      Array.from(
        { length: 25 },
        (_, i) => `var _0x${(4096 + i).toString(16)}=1;`,
      ).join(""),
    ],
    ["credential-capture", '<input type="password" name="p">'],
    ["wasm", "WebAssembly.instantiate(buf)"],
    ["storage-exfiltration", "fetch('/x', {body: document.cookie})"],
  ])("detecta %s", (code, text) => {
    expect(codes(text)).toContain(code);
  });

  it("indica el archivo si se le pasa", () => {
    expect(scanText("eval(x)", "app.js")[0]).toMatchObject({
      file: "app.js",
      severity: "warn",
    });
  });
});

describe("decodeText", () => {
  it("acepta UTF-8 y rechaza binario o UTF-8 inválido", () => {
    expect(decodeText(new TextEncoder().encode("ñandú"))).toBe("ñandú");
    expect(decodeText(new Uint8Array([0x41, 0, 0x42]))).toBeNull();
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0xfd]))).toBeNull();
  });
});
