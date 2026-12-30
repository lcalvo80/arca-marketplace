import { describe, expect, it } from "vitest";
import {
  decideAccess,
  isRole,
  loginPath,
  needsRole,
  requiredRoles,
  safeNextPath,
} from "./access";

describe("requiredRoles", () => {
  it("las rutas públicas no exigen rol", () => {
    expect(requiredRoles("/")).toBeNull();
    expect(requiredRoles("/brand")).toBeNull();
    expect(requiredRoles("/administracion")).toBeNull();
    expect(requiredRoles("/dashboards")).toBeNull();
  });

  it("protege /admin, /dashboard, /library y /onboarding con sus subrutas", () => {
    // La administración pide sesión; los roles internos los comprueba la página.
    expect(requiredRoles("/admin")).toContain("buyer");
    expect(requiredRoles("/admin/reportes")).toContain("creator");
    expect(requiredRoles("/dashboard/ventas")).toEqual(["creator", "admin"]);
    expect(requiredRoles("/library")).toContain("buyer");
    expect(requiredRoles("/onboarding/creador")).toContain("buyer");
  });

  it("pide sesión para comprar y ver pedidos", () => {
    expect(requiredRoles("/comprar/mi-artefacto")).toContain("buyer");
    expect(requiredRoles("/pedidos")).toContain("buyer");
    expect(requiredRoles("/pedidos/123")).toContain("creator");
    expect(requiredRoles("/favoritos")).toContain("buyer");
  });
});

describe("needsRole", () => {
  it("solo las rutas de creador dependen del rol; el resto, de la sesión", () => {
    expect(needsRole("/dashboard/ventas")).toBe(true);
    expect(needsRole("/comprar/mi-artefacto")).toBe(false);
    expect(needsRole("/library")).toBe(false);
    expect(needsRole("/admin")).toBe(false);
    expect(needsRole("/")).toBe(false);
  });
});

describe("decideAccess", () => {
  it("deja pasar en rutas públicas aunque no haya sesión", () => {
    expect(decideAccess("/", null)).toEqual({ type: "allow" });
  });

  it("pide login en rutas protegidas sin sesión", () => {
    expect(decideAccess("/library", null)).toEqual({ type: "login" });
  });

  it("aplica los roles", () => {
    expect(decideAccess("/library", "buyer")).toEqual({ type: "allow" });
    expect(decideAccess("/dashboard", "creator")).toEqual({ type: "allow" });
    expect(decideAccess("/admin", "admin")).toEqual({ type: "allow" });
    expect(decideAccess("/admin", null)).toEqual({ type: "login" });
  });

  it("manda a un comprador del panel de creador a «Hazte creador»", () => {
    expect(decideAccess("/dashboard", "buyer")).toEqual({
      type: "forbidden",
      redirectTo: "/onboarding/creador",
    });
  });
});

describe("safeNextPath", () => {
  it("acepta rutas internas con query y hash", () => {
    expect(safeNextPath("/library")).toBe("/library");
    expect(safeNextPath("/a/x?y=1#z")).toBe("/a/x?y=1#z");
  });

  it.each([
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "library",
    "/ok\nSet-Cookie: x",
    "/" + "a".repeat(600),
    42,
    undefined,
  ])("rechaza %s", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });

  it("usa el valor por defecto indicado", () => {
    expect(safeNextPath("//x", "/library")).toBe("/library");
  });
});

describe("loginPath", () => {
  it("añade next solo si no es la portada", () => {
    expect(loginPath("/")).toBe("/login");
    expect(loginPath("/library?x=1")).toBe("/login?next=%2Flibrary%3Fx%3D1");
    expect(loginPath("//evil.com")).toBe("/login");
  });
});

describe("isRole", () => {
  it("reconoce los roles válidos", () => {
    expect(isRole("creator")).toBe(true);
    expect(isRole("root")).toBe(false);
    expect(isRole(null)).toBe(false);
  });
});
