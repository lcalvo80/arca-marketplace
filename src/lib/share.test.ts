import { describe, expect, it } from "vitest";
import { shareUrl } from "./share";

describe("shareUrl", () => {
  it("añade los UTM sin perder la ruta", () => {
    expect(shareUrl("https://glivik.test/a/kanban", "artifact-kanban")).toBe(
      "https://glivik.test/a/kanban?utm_source=share&utm_medium=social&utm_campaign=artifact-kanban",
    );
  });

  it("sustituye UTM previos en lugar de duplicarlos", () => {
    const url = shareUrl(
      "https://glivik.test/c/ana?utm_source=x",
      "creator-ana",
    );
    expect(new URL(url).searchParams.getAll("utm_source")).toEqual(["share"]);
  });
});
