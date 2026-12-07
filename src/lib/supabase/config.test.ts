import { describe, expect, it } from "vitest";
import { readSupabaseConfig } from "./config";

describe("readSupabaseConfig", () => {
  it("devuelve null si falta alguna variable", () => {
    expect(readSupabaseConfig({})).toBeNull();
    expect(
      readSupabaseConfig({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" }),
    ).toBeNull();
  });

  it("acepta https y localhost", () => {
    expect(
      readSupabaseConfig({
        NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: " sb_publishable_x ",
      }),
    ).toEqual({
      url: "https://x.supabase.co",
      publishableKey: "sb_publishable_x",
    });
    expect(
      readSupabaseConfig({
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k",
      }),
    ).not.toBeNull();
  });

  it("rechaza URLs inválidas o sin https", () => {
    expect(
      readSupabaseConfig({
        NEXT_PUBLIC_SUPABASE_URL: "no-es-url",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k",
      }),
    ).toBeNull();
    expect(
      readSupabaseConfig({
        NEXT_PUBLIC_SUPABASE_URL: "http://x.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k",
      }),
    ).toBeNull();
  });
});
