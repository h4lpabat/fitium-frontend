import { screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { logout } from "@/features/auth/api/auth.api";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { createTestQueryClient, renderWithProviders } from "@/shared/test/render";

import { MainNav } from "./main-nav";

vi.mock("@/features/auth/api/auth.api", () => ({ logout: vi.fn() }));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

function setup(route = "/") {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(["categories"], [{ id: "1" }]);

  const view = renderWithProviders(
    <Routes>
      <Route path="/login" element={<p>Pantalla de acceso</p>} />
      <Route path="*" element={<MainNav />} />
    </Routes>,
    { route, queryClient },
  );

  return { ...view, queryClient };
}

const moreButton = () => screen.getByRole("button", { name: /Más/ });

beforeEach(() => {
  vi.mocked(logout).mockReset();
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.warning).mockClear();
  useAuthStore.setState({
    accessToken: "a",
    refreshToken: "r",
    user: { id: "1", name: "Ana Pérez" } as never,
  });
});

describe("MainNav", () => {
  it("marca con aria-current la sección activa", () => {
    setup("/ventas");

    expect(screen.getByRole("link", { name: "Ventas" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it.each(["/cajas/historial", "/abrir", "/cerrar/5"])(
    "Caja sigue activa en %s",
    (route) => {
      setup(route);

      expect(screen.getByRole("link", { name: "Caja" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    },
  );

  it.each(["/administracion", "/mi-cuenta"])("resalta Más en %s", (route) => {
    setup(route);

    expect(moreButton().className).toContain("bg-secondary");
  });

  it("Más no se resalta en una ruta principal", () => {
    setup("/ventas");

    expect(moreButton().className).not.toContain("bg-secondary");
  });

  it("al elegir una opción del popover se cierra", async () => {
    const { user } = setup("/");

    await user.click(moreButton());
    await user.click(await screen.findByRole("link", { name: "Categorías" }));

    expect(
      screen.queryByRole("link", { name: "Categorías" }),
    ).not.toBeInTheDocument();
  });

  it("cerrar sesión desde el popover navega a /login", async () => {
    vi.mocked(logout).mockResolvedValue();
    const { user, queryClient } = setup("/");

    await user.click(moreButton());
    await user.click(
      await screen.findByRole("button", { name: "Cerrar sesión" }),
    );

    expect(await screen.findByText("Pantalla de acceso")).toBeInTheDocument();
    expect(logout).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(["categories"])).toBeUndefined();
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  // --- Arreglos (rojo antes de migrar) ---
  it("el popover tiene nombre accesible", async () => {
    const { user } = setup("/");

    await user.click(moreButton());

    const dialog = await screen.findByRole("dialog", { name: "Más opciones" });
    expect(
      within(dialog).getByRole("link", { name: "Categorías" }),
    ).toBeInTheDocument();
  });

  it("si el servidor no confirma, cierra igual sin toast de error técnico", async () => {
    vi.mocked(logout).mockRejectedValue(new Error("Network Error"));
    const { user } = setup("/");

    await user.click(moreButton());
    await user.click(
      await screen.findByRole("button", { name: "Cerrar sesión" }),
    );

    expect(await screen.findByText("Pantalla de acceso")).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.warning).toHaveBeenCalledTimes(1);
  });

  it("doble clic en cerrar sesión no la ejecuta dos veces", async () => {
    let resolve!: () => void;
    vi.mocked(logout).mockImplementation(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    const { user } = setup("/");

    await user.click(moreButton());
    await user.dblClick(
      await screen.findByRole("button", { name: "Cerrar sesión" }),
    );
    resolve();

    expect(await screen.findByText("Pantalla de acceso")).toBeInTheDocument();
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
