import { screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";

// TODO(migration): mock the feature path together with use-logout.ts.
import { logout } from "@/api/auth.api";
import { SessionExpiredError } from "@/shared/api/http";
import { createTestQueryClient, renderWithProviders } from "@/test/render";

import { useLogout, type UseLogoutOptions } from "./use-logout";

vi.mock("@/api/auth.api", () => ({ logout: vi.fn() }));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

function LogoutButton(props: UseLogoutOptions) {
  const { logout: doLogout, isLoggingOut } = useLogout(props);

  return (
    <button type="button" onClick={() => void doLogout()}>
      {isLoggingOut ? "Cerrando…" : "Cerrar sesión"}
    </button>
  );
}

function setup(props: UseLogoutOptions = {}) {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(["categories"], [{ id: "1" }]);

  const view = renderWithProviders(
    <Routes>
      <Route path="/cuenta" element={<LogoutButton {...props} />} />
      <Route path="/login" element={<h1>Iniciar sesión</h1>} />
    </Routes>,
    { route: "/cuenta", queryClient },
  );

  return { ...view, queryClient };
}

describe("useLogout", () => {
  beforeEach(() => {
    vi.mocked(logout).mockReset();
    vi.mocked(toast.success).mockClear();
    vi.mocked(toast.error).mockClear();
    vi.mocked(toast.warning).mockClear();
  });

  it("revoca, limpia la caché, navega a /login y confirma con un toast", async () => {
    vi.mocked(logout).mockResolvedValue();
    const { user, queryClient } = setup();

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(
      await screen.findByRole("heading", { name: "Iniciar sesión" }),
    ).toBeInTheDocument();
    expect(logout).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(["categories"])).toBeUndefined();
    expect(toast.success).toHaveBeenCalledWith("Sesión cerrada", {
      description: "Has cerrado sesión correctamente.",
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("si el servidor no confirma, cierra igual y avisa en lenguaje sencillo, sin toast de error técnico", async () => {
    vi.mocked(logout).mockRejectedValue(new Error("Network Error"));
    const { user, queryClient } = setup();

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(
      await screen.findByRole("heading", { name: "Iniciar sesión" }),
    ).toBeInTheDocument();
    expect(queryClient.getQueryData(["categories"])).toBeUndefined();
    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.warning).toHaveBeenCalledTimes(1);
    const [title, options] = vi.mocked(toast.warning).mock.calls[0];
    expect(`${title} ${options?.description}`).not.toMatch(/network|error/i);
  });

  it("con la sesión ya expirada no muestra aviso de fallo", async () => {
    vi.mocked(logout).mockRejectedValue(new SessionExpiredError());
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    await screen.findByRole("heading", { name: "Iniciar sesión" });
    expect(toast.warning).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("notify: false no muestra ningún toast (p. ej. tras cambiar la contraseña)", async () => {
    vi.mocked(logout).mockRejectedValue(new Error("x"));
    const { user } = setup({ notify: false });

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    await screen.findByRole("heading", { name: "Iniciar sesión" });
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("ignora clics repetidos mientras se cierra la sesión", async () => {
    let resolve!: () => void;
    vi.mocked(logout).mockImplementation(
      () => new Promise<void>((r) => (resolve = r)),
    );
    const { user } = setup();

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    await user.click(screen.getByRole("button", { name: "Cerrando…" }));

    expect(logout).toHaveBeenCalledTimes(1);
    resolve();
    await screen.findByRole("heading", { name: "Iniciar sesión" });
  });

  it("onBeforeNavigate se ejecuta antes de salir (p. ej. cerrar un menú)", async () => {
    vi.mocked(logout).mockResolvedValue();
    const onBeforeNavigate = vi.fn();
    const { user } = setup({ onBeforeNavigate });

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    await waitFor(() => expect(onBeforeNavigate).toHaveBeenCalledTimes(1));
  });
});
