import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { authorizedCron } = await import("./cron");

// Valor de prueba (24 caracteres), no es un secreto real.
const SECRET = "c".repeat(24);

describe("authorizedCron (tareas programadas)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("acepta la cabecera exacta Bearer <CRON_SECRET>", () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    expect(authorizedCron(`Bearer ${SECRET}`)).toBe(true);
  });

  it("ignora los espacios alrededor del secreto guardado", () => {
    vi.stubEnv("CRON_SECRET", `  ${SECRET}\n`);
    expect(authorizedCron(`Bearer ${SECRET}`)).toBe(true);
  });

  it("rechaza sin cabecera, con otro secreto o sin la palabra Bearer", () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    expect(authorizedCron(null)).toBe(false);
    expect(authorizedCron("")).toBe(false);
    expect(authorizedCron(`Bearer ${SECRET}x`)).toBe(false);
    expect(authorizedCron(`Bearer ${SECRET.slice(0, -1)}X`)).toBe(false);
    expect(authorizedCron(SECRET)).toBe(false);
  });

  it("cierra la puerta si falta el secreto o es corto (menos de 16)", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(authorizedCron("Bearer ")).toBe(false);
    const short = "c".repeat(15);
    vi.stubEnv("CRON_SECRET", short);
    expect(authorizedCron(`Bearer ${short}`)).toBe(false);
  });
});
