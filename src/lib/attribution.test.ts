import { describe, expect, it } from "vitest";
import {
  inviteUrl,
  pickAttribution,
  refFromPath,
  withAttribution,
} from "./attribution";

describe("atribución", () => {
  it("toma UTM y referido válidos e ignora lo demás", () => {
    expect(
      pickAttribution({
        utm_source: "x",
        utm_medium: "social",
        utm_campaign: "lanzamiento-2026",
        ref: "Lucia_Demo",
        otra: "cosa",
        utm_content: "<script>",
      }),
    ).toEqual({
      utm_source: "x",
      utm_medium: "social",
      utm_campaign: "lanzamiento-2026",
      ref: "lucia_demo",
    });
    expect(pickAttribution({ utm_source: ["a", "b"] })).toEqual({});
  });

  it("también lee formularios", () => {
    const fd = new FormData();
    fd.set("ref", "ana");
    fd.set("utm_source", "a".repeat(81));
    expect(pickAttribution(fd)).toEqual({ ref: "ana" });
  });

  it("monta y lee el referido en rutas internas", () => {
    const path = withAttribution("/onboarding/creador", { ref: "ana" });
    expect(path).toBe("/onboarding/creador?ref=ana");
    expect(refFromPath(path)).toBe("ana");
    expect(refFromPath("/library")).toBeNull();
  });

  it("enlace de invitación", () => {
    expect(inviteUrl("https://glivik.test/", "ana")).toBe(
      "https://glivik.test/creators?ref=ana",
    );
  });
});
