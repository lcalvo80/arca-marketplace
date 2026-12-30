import { describe, expect, it } from "vitest";
import { nextCheckDelay } from "./order-watch";

describe("nextCheckDelay", () => {
  it("empieza pronto, espacia las comprobaciones y termina a los dos minutos", () => {
    const delays: number[] = [];
    for (let n = 0; ; n++) {
      const delay = nextCheckDelay(n);
      if (delay === null) break;
      delays.push(delay);
    }
    expect(delays[0]).toBe(2_000);
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
    expect(delays.reduce((a, b) => a + b, 0)).toBe(120_000);
  });
});
