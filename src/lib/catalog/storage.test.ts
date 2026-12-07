import { describe, expect, it } from "vitest";
import { publicStorageUrl } from "./storage";

const base = "https://abc.supabase.co/";

describe("publicStorageUrl", () => {
  it("construye la URL pública del bucket", () => {
    expect(
      publicStorageUrl(base, "artifact-media", "u1/a1/portada_v2.png"),
    ).toBe(
      "https://abc.supabase.co/storage/v1/object/public/artifact-media/u1/a1/portada_v2.png",
    );
  });

  it("rechaza rutas vacías, absolutas o con «..»", () => {
    expect(publicStorageUrl(base, "avatars", null)).toBeUndefined();
    expect(publicStorageUrl(base, "avatars", "")).toBeUndefined();
    expect(publicStorageUrl(base, "avatars", "/etc/passwd")).toBeUndefined();
    expect(publicStorageUrl(base, "avatars", "u1/../../x")).toBeUndefined();
    expect(publicStorageUrl(base, "avatars", "u1/a?b=c")).toBeUndefined();
  });

  it("sin Supabase configurado no devuelve nada", () => {
    expect(publicStorageUrl(undefined, "avatars", "u1/a.png")).toBeUndefined();
  });
});

describe("storageUrl", () => {
  it("usa la URL configurada del proyecto", async () => {
    const { storageUrl } = await import("./storage");
    const prev = process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
    expect(storageUrl("artifact-media", "a/b.png")).toBe(
      "https://x.supabase.co/storage/v1/object/public/artifact-media/a/b.png",
    );
    process.env.NEXT_PUBLIC_SUPABASE_URL = prev;
  });
});
