import { screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { logout } from "@/features/auth/api/auth.api";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { createTestQueryClient, renderWithProviders } from "@/shared/test/render";

import { ConnectedAppLayout } from "./connected-app-layout";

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
      <Route path="/" element={<ConnectedAppLayout />}>
        <Route path="*" element={<h1>Contenido</h1>} />
      </Route>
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

describe("ConnectedAppLayout", () => {
  it("muestra en el menú Más el usuario de la sesión actual", async () => {
    const { user } = setup("/");

    await user.click(moreButton());

    const dialog = await screen.findByRole("dialog", { name: "Más opciones" });
    expect(within(dialog).getByText("Ana Pérez")).toBeInTheDocument();
  });

  it("sin usuario en la sesión ofrece iniciar sesión", async () => {
    useAuthStore.setState({ user: null });
    const { user } = setup("/");

    await user.click(moreButton());

    const dialog = await screen.findByRole("dialog", { name: "Más opciones" });
    expect(
      within(dialog).getByRole("link", { name: "Iniciar sesión" }),
    ).toBeInTheDocument();
  });

  it("renderiza la ruta hija dentro del contenido principal", () => {
    setup("/ventas");

    expect(
      within(screen.getByRole("main")).getByRole("heading", {
        level: 1,
        name: "Contenido",
      }),
    ).toBeInTheDocument();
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
    let resolveLogout!: () => void;
    vi.mocked(logout).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveLogout = resolve;
        }),
    );
    const { user } = setup("/");

    await user.click(moreButton());
    await user.dblClick(
      await screen.findByRole("button", { name: "Cerrar sesión" }),
    );
    resolveLogout();

    expect(await screen.findByText("Pantalla de acceso")).toBeInTheDocument();
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
