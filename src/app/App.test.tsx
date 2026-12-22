import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

/** The router is created when App is imported, so the hash must be set first. */
async function renderAppAt(hash: string, { isSignedIn = true } = {}) {
  window.location.hash = hash;
  vi.resetModules();

  const { useAuthStore } = await import("@/features/auth/store/auth.store");
  useAuthStore.setState(
    isSignedIn
      ? {
          accessToken: "access-token",
          refreshToken: "refresh-token",
          user: { id: "1", name: "Ana Pérez" },
        }
      : { accessToken: null, refreshToken: null, user: null },
  );
  const { default: App } = await import("./App");

  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <App />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
});

// The first dynamic import transforms the whole app, which can exceed 5 s.
describe("App routes", { timeout: 30_000 }, () => {
  it.each(["#/rutinas", "#/administracion"])(
    "shows the not found page on the removed route %s",
    async (hash) => {
      await renderAppAt(hash);

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Página no encontrada",
        }),
      ).toBeInTheDocument();
    },
  );

  it.each([
    ["#/olvide-contrasena", "Recuperar contraseña"],
    ["#/restablecer-contrasena", "Nueva contraseña"],
  ])("serves %s without a session", async (hash, title) => {
    await renderAppAt(hash, { isSignedIn: false });

    expect(
      await screen.findByRole("heading", { level: 1, name: title }),
    ).toBeInTheDocument();
  });

  it("links the login to the recovery screen through the hash router", async () => {
    await renderAppAt("#/login", { isSignedIn: false });

    expect(
      await screen.findByRole("link", { name: "¿Olvidaste tu contraseña?" }),
    ).toHaveAttribute("href", "#/olvide-contrasena");
  });

  it("resets the password from the emailed link and ends the local session", async () => {
    const token = `aB3_-${"x".repeat(38)}`;
    await renderAppAt(`#/restablecer-contrasena?token=${token}`);
    const { http } = await import("@/shared/api/http");
    const { useAuthStore } = await import("@/features/auth/store/auth.store");
    const post = vi.spyOn(http, "post").mockResolvedValue({ data: {} });
    const user = userEvent.setup();

    await user.type(
      await screen.findByLabelText("Nueva contraseña"),
      "Nueva123!",
    );
    await user.type(screen.getByLabelText("Confirmar contraseña"), "Nueva123!");
    await user.click(
      screen.getByRole("button", { name: "Guardar contraseña" }),
    );

    expect(
      await screen.findByText(
        "Contraseña actualizada. Ya puedes iniciar sesión con la nueva.",
      ),
    ).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith("/auth/reset-password", {
      token,
      newPassword: "Nueva123!",
    });
    await waitFor(() => expect(window.location.hash).toBe("#/login"));
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});
