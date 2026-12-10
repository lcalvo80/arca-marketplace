import { describe, expect, it } from "vitest";
import {
  consentFromCookieHeader,
  parseConsent,
  serializeConsent,
} from "./consent";

describe("consentimiento de cookies", () => {
  it("guarda y lee la elección", () => {
    expect(parseConsent(serializeConsent({ analytics: true }))).toEqual({
      analytics: true,
    });
    expect(parseConsent(serializeConsent({ analytics: false }))).toEqual({
      analytics: false,
    });
  });

  it("sin elección válida no hay consentimiento", () => {
    expect(parseConsent(undefined)).toBeNull();
    expect(parseConsent("v1.analytics=si")).toBeNull();
    expect(parseConsent("v2.analytics=1")).toBeNull();
  });

  it("lo encuentra entre otras cookies", () => {
    expect(
      consentFromCookieHeader("a=1; glivik_consent=v1.analytics=0; b=2"),
    ).toEqual({ analytics: false });
    expect(consentFromCookieHeader("a=1")).toBeNull();
  });
});
