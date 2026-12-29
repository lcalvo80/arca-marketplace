import { describe, expect, it } from "vitest";
import { areasFor, holds, isStaff, needsMfa, NO_ACCESS } from "./staff";

const moderator = { ...NO_ACCESS, roles: ["moderator" as const] };
const admin = { ...NO_ACCESS, isAdmin: true };

describe("roles internos", () => {
  it("cada rol ve solo su área; el admin, todas", () => {
    expect(areasFor(moderator).map((a) => a.href)).toEqual([
      "/admin",
      "/admin/indicadores",
      "/admin/reportes",
      "/admin/compatibilidad",
    ]);
    expect(areasFor(admin)).toHaveLength(16);
    expect(
      areasFor({ ...NO_ACCESS, roles: ["finance"] }).map((a) => a.href),
    ).toEqual([
      "/admin/indicadores",
      "/admin/devoluciones",
      "/admin/pedidos",
      "/admin/disputas",
      "/admin/contabilidad",
    ]);
    // Las devoluciones las ve soporte (decide correcciones y rechazos) y finanzas.
    expect(
      areasFor({ ...NO_ACCESS, roles: ["support"] }).map((a) => a.href),
    ).toEqual(["/admin/indicadores", "/admin/soporte", "/admin/devoluciones"]);
    expect(areasFor(NO_ACCESS)).toEqual([]);
  });

  it("un rol interno nunca equivale a admin", () => {
    expect(holds(moderator, "admin")).toBe(false);
    expect(holds(moderator, "finance")).toBe(false);
    expect(holds(admin, "finance")).toBe(true);
  });

  it("pide la verificación solo al equipo y solo si se exige", () => {
    expect(isStaff(NO_ACCESS)).toBe(false);
    expect(needsMfa({ ...moderator, mfaRequired: true, mfaOk: false })).toBe(
      true,
    );
    expect(needsMfa({ ...moderator, mfaRequired: true, mfaOk: true })).toBe(
      false,
    );
    expect(needsMfa({ ...NO_ACCESS, mfaRequired: true, mfaOk: false })).toBe(
      false,
    );
  });
});
