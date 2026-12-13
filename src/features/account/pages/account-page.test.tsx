import { screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { logout } from "@/features/auth/api/auth.api";
import { useAuthStore } from "@/features/auth";
import { createTestQueryClient, renderWithProviders } from "@/shared/test/render";

import { Account } from "./account-page";

vi.mock("@/features/auth/api/auth.api", () => ({ logout: vi.fn() }));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

function setup() {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(["categories"], [{ id: "1" }]);

  const view = renderWithProviders(
    <Routes>
      <Route path="/mi-cuenta" element={<Account />} />
      <Route path="/login" element={<p>Pantalla de acceso</p>} />
    </Routes>,
    { route: "/mi-cuenta", queryClient },
  );

  return { ...view, queryClient };
}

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

describe("Account", () => {
  it("muestra el nombre y el enlace para cambiar la contraseña", () => {
    setup();

    expect(
      screen.getByRole("heading", { level: 1, name: "Mi cuenta" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ana Pérez")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Cambiar contraseña" }),
    ).toHaveAttribute("href", "/mi-cuenta/contrasena");
  });

  it("sin sesión invita a iniciar sesión", () => {
    useAuthStore.setState({ user: null });
    setup();

    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("cerrar sesión revoca, vacía la caché, avisa y navega a /login", async () => {
    vi.mocked(logout).mockResolvedValue();
    const { user, queryClient } = setup();

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(await screen.findByText("Pantalla de acceso")).toBeInTheDocument();
    expect(logout).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(["categories"])).toBeUndefined();
    expect(toast.success).toHaveBeenCalledWith("Sesión cerrada", {
      description: "Has cerrado sesión correctamente.",
    });
  });

  // --- Arreglos (rojo antes de migrar) ---
  it("si el servidor no confirma, cierra igual y avisa sin toast de error técnico", async () => {
    vi.mocked(logout).mockRejectedValue(new Error("Network Error"));
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(await screen.findByText("Pantalla de acceso")).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.warning).toHaveBeenCalledTimes(1);
  });

  it("doble clic no cierra sesión dos veces", async () => {
    let resolve!: () => void;
    vi.mocked(logout).mockImplementation(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    const { user } = setup();
    const button = screen.getByRole("button", { name: "Cerrar sesión" });

    await user.dblClick(button);
    resolve();

    await waitFor(() =>
      expect(screen.getByText("Pantalla de acceso")).toBeInTheDocument(),
    );
    expect(logout).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it("el nombre de la tarjeta es un encabezado de nivel 2", () => {
    setup();

    expect(
      screen.getByRole("heading", { level: 2, name: "Ana Pérez" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["JHON PÉREZ", "Jhon Pérez"],
    ["maría de la cruz", "María de la Cruz"],
    ["Ana McDonald", "Ana McDonald"],
  ])(
    "shows the signed-in user name %s as %s and keeps the stored name raw",
    (rawUserName, displayedUserName) => {
      useAuthStore.setState({
        user: { id: "1", name: rawUserName } as never,
      });
      setup();

      expect(
        screen.getByRole("heading", { level: 2, name: displayedUserName }),
      ).toBeInTheDocument();
      expect(useAuthStore.getState().user?.name).toBe(rawUserName);
    },
  );
});
