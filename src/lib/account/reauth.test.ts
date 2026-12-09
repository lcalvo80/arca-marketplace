import { describe, expect, it } from "vitest";
import { isRecentSignIn, lastSignInAt } from "./reauth";

describe("reautenticación (IAM-02)", () => {
  const now = 1_800_000_000;

  it("toma el último método de autenticación", () => {
    expect(
      lastSignInAt({
        amr: [
          { method: "password", timestamp: now - 5000 },
          { method: "otp", timestamp: now - 100 },
        ],
      }),
    ).toBe(now - 100);
    expect(lastSignInAt({})).toBeNull();
    expect(lastSignInAt({ amr: [{ method: "password" }] })).toBeNull();
  });

  it("solo vale un inicio de sesión de los últimos 15 minutos", () => {
    expect(isRecentSignIn({ amr: [{ timestamp: now - 60 }] }, now)).toBe(true);
    expect(isRecentSignIn({ amr: [{ timestamp: now - 16 * 60 }] }, now)).toBe(
      false,
    );
    expect(isRecentSignIn({ amr: [{ timestamp: now + 3600 }] }, now)).toBe(
      false,
    );
    expect(isRecentSignIn({ amr: "x" }, now)).toBe(false);
  });
});
