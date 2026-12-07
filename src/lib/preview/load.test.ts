import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PREVIEW_MAX_BYTES } from "./document";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/catalog/queries", () => ({ CATALOG_TAG: "catalog" }));

const { loadPreviewDocument } = await import("./load");

const BASE = "https://demo.supabase.co";
const OK_URL = `${BASE}/storage/v1/object/public/artifact-demos/a/demo.html`;

function respond(body: BodyInit | null, init?: ResponseInit) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(body, init));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("loadPreviewDocument", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", `${BASE}/`);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("descarga la demo del bucket y la envuelve con la CSP", async () => {
    const fetchMock = respond("<h1>Hola</h1>");
    const doc = await loadPreviewDocument(OK_URL);
    expect(doc).toContain("Content-Security-Policy");
    expect(doc).toContain("<h1>Hola</h1>");
    expect(fetchMock).toHaveBeenCalledWith(
      OK_URL,
      expect.objectContaining({ redirect: "error" }),
    );
  });

  it("rechaza URLs fuera del bucket de demos sin hacer la petición", async () => {
    const fetchMock = respond("x");
    for (const url of [
      "https://evil.example/demo.html",
      `${BASE}/storage/v1/object/public/avatars/a.html`,
      `${BASE}.evil.example/storage/v1/object/public/artifact-demos/a.html`,
    ]) {
      expect(await loadPreviewDocument(url)).toBeNull();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sin Supabase configurado no carga nada", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(await loadPreviewDocument(OK_URL)).toBeNull();
  });

  it("devuelve null si la red falla o la respuesta no es correcta", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("red")));
    expect(await loadPreviewDocument(OK_URL)).toBeNull();
    respond("no", { status: 404 });
    expect(await loadPreviewDocument(OK_URL)).toBeNull();
  });

  it("rechaza demos que declaran o envían más del tamaño máximo", async () => {
    respond("x", {
      headers: { "content-length": String(PREVIEW_MAX_BYTES + 1) },
    });
    expect(await loadPreviewDocument(OK_URL)).toBeNull();
    respond(new Uint8Array(PREVIEW_MAX_BYTES + 1).fill(97));
    expect(await loadPreviewDocument(OK_URL)).toBeNull();
  });
});
