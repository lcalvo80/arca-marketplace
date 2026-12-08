import { describe, expect, it } from "vitest";
import { livePreviewEnabled } from "./flags";

describe("livePreviewEnabled", () => {
  it("está apagada por defecto (SEC-02)", () => {
    expect(livePreviewEnabled({})).toBe(false);
    expect(livePreviewEnabled({ LIVE_PREVIEW_ENABLED: "true" })).toBe(false);
  });

  it("solo se enciende con 1", () => {
    expect(livePreviewEnabled({ LIVE_PREVIEW_ENABLED: " 1 " })).toBe(true);
  });
});
