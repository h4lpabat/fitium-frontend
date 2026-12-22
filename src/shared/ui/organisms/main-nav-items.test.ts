import { LayoutDashboard, Wallet } from "lucide-react";
import { describe, expect, it } from "vitest";

import {
  accountNavigation,
  adminNavigation,
  matchesPath,
  primaryNavigation,
  type NavigationItem,
} from "./main-nav-items";

const exactItem: NavigationItem = {
  to: "/",
  label: "Dashboard",
  icon: LayoutDashboard,
  end: true,
};

const prefixItem: NavigationItem = {
  to: "/cajas",
  label: "Caja",
  icon: Wallet,
  aliases: ["/abrir", "/cerrar"],
};

describe("matchesPath", () => {
  it("matches an exact item only on its own path", () => {
    expect(matchesPath("/", exactItem)).toBe(true);
    expect(matchesPath("/ventas", exactItem)).toBe(false);
  });

  it("matches a prefix item on its path and nested paths", () => {
    expect(matchesPath("/cajas", prefixItem)).toBe(true);
    expect(matchesPath("/cajas/historial", prefixItem)).toBe(true);
  });

  it("does not match a sibling path that merely shares the prefix text", () => {
    expect(matchesPath("/cajasx", prefixItem)).toBe(false);
  });

  it("matches aliases and their nested paths", () => {
    expect(matchesPath("/abrir", prefixItem)).toBe(true);
    expect(matchesPath("/cerrar/confirmar", prefixItem)).toBe(true);
    expect(matchesPath("/abrirx", prefixItem)).toBe(false);
  });

  it("does not use aliases or nested paths for exact items", () => {
    const exactWithAlias: NavigationItem = { ...exactItem, aliases: ["/inicio"] };
    expect(matchesPath("/inicio", exactWithAlias)).toBe(false);
  });
});

describe("navigation config", () => {
  it("keeps the primary, admin and account destinations in order", () => {
    expect(primaryNavigation.map((navigationItem) => navigationItem.to)).toEqual([
      "/",
      "/cajas",
      "/ventas",
      "/membresias",
      "/clientes",
      "/productos",
      "/planes",
    ]);
    expect(adminNavigation.map((navigationItem) => navigationItem.to)).toEqual([
      "/categorias",
    ]);
    expect(accountNavigation.map((navigationItem) => navigationItem.to)).toEqual([
      "/mi-cuenta",
      "/mi-cuenta/contrasena",
    ]);
  });

  it("does not offer the removed routines and administration screens", () => {
    const allLabels = [
      ...primaryNavigation,
      ...adminNavigation,
      ...accountNavigation,
    ].map((navigationItem) => navigationItem.label);

    expect(allLabels).not.toContain("Rutinas");
    expect(allLabels).not.toContain("Administración");
  });
});
