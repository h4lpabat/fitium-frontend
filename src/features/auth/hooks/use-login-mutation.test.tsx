import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { useLoginMutation } from "./use-login-mutation";

const { login, getLoginErrorMessage } = vi.hoisted(() => ({
  login: vi.fn(),
  getLoginErrorMessage: vi.fn(),
}));

vi.mock("@/features/auth/api/auth.api", () => ({
  login,
  getLoginErrorMessage,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const session = {
  accessToken: "access",
  refreshToken: "refresh",
  user: { id: "u1", name: "Ana" },
};

function renderLoginMutation(route = "/login") {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(["categories"], [{ id: "1" }]);
  const onLoginError = vi.fn();
  const currentLocation = { pathname: "" };

  function LocationProbe({ children }: { children: ReactNode }) {
    currentLocation.pathname = useLocation().pathname;
    return <>{children}</>;
  }

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route
            path="*"
            element={<LocationProbe>{children}</LocationProbe>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );

  const { result } = renderHook(() => useLoginMutation({ onLoginError }), {
    wrapper,
  });

  return { result, queryClient, onLoginError, currentLocation };
}

describe("useLoginMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logs in with the trimmed email, greets, clears the cache and goes to the safe next path", async () => {
    login.mockResolvedValue(session);
    const { result, queryClient, onLoginError, currentLocation } =
      renderLoginMutation(`/login?next=${encodeURIComponent("/cajas")}`);

    act(() => {
      result.current.mutate({
        email: "  ana@fitium.app  ",
        password: "secreto123",
      });
    });

    await waitFor(() => expect(currentLocation.pathname).toBe("/cajas"));
    expect(login).toHaveBeenCalledWith("ana@fitium.app", "secreto123");
    expect(toast.success).toHaveBeenCalledWith("Bienvenido de nuevo", {
      description: "Hola, Ana.",
    });
    expect(queryClient.getQueryData(["categories"])).toBeUndefined();
    expect(onLoginError).not.toHaveBeenCalled();
  });

  it.each([
    ["JHON PÉREZ", "Hola, Jhon."],
    ["maría de la cruz", "Hola, María."],
    ["JUAN P.", "Hola, Juan."],
    ["J.P. MORGAN", "Hola, J.P."],
    ["McKenzie López", "Hola, McKenzie."],
  ])(
    "greets the user %s by the display-formatted first name like the dashboard and keeps the session name raw",
    async (rawUserName, expectedGreeting) => {
      const rawSession = { ...session, user: { id: "u1", name: rawUserName } };
      login.mockResolvedValue(rawSession);
      const { result } = renderLoginMutation();

      act(() => {
        result.current.mutate({ email: "ana@fitium.app", password: "secreto123" });
      });

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith("Bienvenido de nuevo", {
          description: expectedGreeting,
        }),
      );
      expect(rawSession.user.name).toBe(rawUserName);
    },
  );

  it("goes to / when next is unsafe", async () => {
    login.mockResolvedValue(session);
    const { result, currentLocation } = renderLoginMutation(
      `/login?next=${encodeURIComponent("//evil.com")}`,
    );

    act(() => {
      result.current.mutate({ email: "ana@fitium.app", password: "secreto123" });
    });

    await waitFor(() => expect(currentLocation.pathname).toBe("/"));
  });

  it("reports a readable message on failure without a toast or navigation", async () => {
    const error = new Error("boom");
    login.mockRejectedValue(error);
    getLoginErrorMessage.mockReturnValue("Correo o contraseña incorrectos.");
    const { result, onLoginError, currentLocation } = renderLoginMutation();

    act(() => {
      result.current.mutate({ email: "ana@fitium.app", password: "secreto123" });
    });

    await waitFor(() =>
      expect(onLoginError).toHaveBeenCalledWith(
        "Correo o contraseña incorrectos.",
      ),
    );
    expect(getLoginErrorMessage).toHaveBeenCalledWith(
      error,
      "No se pudo completar la operación. Inténtalo de nuevo.",
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(currentLocation.pathname).toBe("/login");
  });
});
