import { screen, waitFor } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { login } from "@/api/auth.api";
import { useAuthStore } from "@/store/auth.store";
import { renderWithProviders } from "@/test/render";

import { Login } from "./login";

vi.mock("@/api/auth.api", () => ({
  login: vi.fn(),
  getLoginErrorMessage: vi.fn(() => "error"),
}));

const EXPIRED_MESSAGE =
  "Tu sesión expiró. Inicia sesión de nuevo para continuar.";

function CurrentPath() {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
}

beforeEach(() => {
  localStorage.clear();
  useAuthStore.setState({
    accessToken: null,
    refreshToken: null,
    user: null,
    sessionUpdatedAt: 0,
    endReason: null,
  });
});

describe("Login", () => {
  it("no precarga credenciales: correo y contraseña vacíos", () => {
    renderWithProviders(<Login />);

    expect(screen.getByLabelText("Correo electrónico")).toHaveValue("");
    expect(screen.getByLabelText("Contraseña")).toHaveValue("");
  });

  it("usa los atributos autoComplete correctos", () => {
    renderWithProviders(<Login />);

    expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute(
      "autocomplete",
      "email",
    );
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute(
      "autocomplete",
      "current-password",
    );
  });

  it("muestra el aviso de sesión expirada cuando el motivo es 'expired'", () => {
    useAuthStore.getState().clearSession("expired");

    renderWithProviders(<Login />);

    expect(screen.getByText(EXPIRED_MESSAGE)).toBeInTheDocument();
    // Se monta ya con el texto: solo role="alert" se anuncia (I1).
    expect(
      screen.getByText(EXPIRED_MESSAGE).closest("[data-slot=alert]"),
    ).toHaveAttribute("role", "alert");
  });

  it("no muestra el aviso si no hubo expiración", () => {
    renderWithProviders(<Login />);

    expect(screen.queryByText(EXPIRED_MESSAGE)).not.toBeInTheDocument();
  });

  it("login correcto tras expirar: limpia el motivo y vuelve a la ruta de origen", async () => {
    useAuthStore.getState().clearSession("expired");
    vi.mocked(login).mockImplementation(async () => {
      const session = {
        accessToken: "a",
        refreshToken: "r",
        user: { id: "u1", name: "Ana" },
      };
      useAuthStore.getState().setSession(session);
      return session;
    });

    const { user } = renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<CurrentPath />} />
      </Routes>,
      { route: `/login?next=${encodeURIComponent("/productos")}` },
    );

    await user.type(screen.getByLabelText("Correo electrónico"), "ana@fitium.app");
    await user.type(screen.getByLabelText("Contraseña"), "secreto123");
    await user.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() =>
      expect(screen.getByTestId("current-path")).toHaveTextContent("/productos"),
    );
    expect(useAuthStore.getState().endReason).toBeNull();
  });
});

describe("Login: destino tras iniciar sesión (?next=, M-5)", () => {
  async function loginWithNext(next: string) {
    vi.mocked(login).mockResolvedValue({
      accessToken: "a",
      refreshToken: "r",
      user: { id: "u1", name: "Ana" },
    });

    const { user } = renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<CurrentPath />} />
      </Routes>,
      { route: `/login?next=${encodeURIComponent(next)}` },
    );

    await user.type(screen.getByLabelText("Correo electrónico"), "ana@fitium.app");
    await user.type(screen.getByLabelText("Contraseña"), "secreto123");
    await user.click(screen.getByRole("button", { name: /entrar/i }));

    return screen.findByTestId("current-path");
  }

  it("una ruta interna válida se respeta: /cajas", async () => {
    expect(await loginWithNext("/cajas")).toHaveTextContent(/^\/cajas$/);
  });

  it.each([
    "/\\evil.com",
    "//evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "/\tevil.com",
    "/foo\\bar",
    "cajas",
  ])("rechaza %j y vuelve a /", async (next) => {
    expect(await loginWithNext(next)).toHaveTextContent(/^\/$/);
  });
});
