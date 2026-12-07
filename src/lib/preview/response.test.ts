import { describe, expect, it } from "vitest";
import { previewResponse } from "./response";

describe("previewResponse", () => {
  it("sirve la demo con la CSP sandbox y la caché indicada", async () => {
    const res = previewResponse("<p>hola</p>", "private, no-store");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("content-security-policy")).toMatch(
      /^sandbox allow-scripts/,
    );
    expect(await res.text()).toBe("<p>hola</p>");
  });

  it("responde 404 sin caché si no hay demo", () => {
    const res = previewResponse(null, "public, max-age=60");
    expect(res.status).toBe(404);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-security-policy")).toContain("sandbox");
  });
});
