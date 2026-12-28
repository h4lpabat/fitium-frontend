import { screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { login } from "@/features/auth/api/auth.api";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { renderWithProviders } from "@/shared/test/render";

import { Login } from "./login-page";

vi.mock("@/features/auth/api/auth.api", () => ({
  login: vi.fn(),
  getLoginErrorMessage: vi.fn(() => "Correo o contraseña incorrectos."),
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

describe("Login: caracterización (formulario)", () => {
  it("etiquetas, botones y encabezados", () => {
    renderWithProviders(<Login />);

    expect(screen.getByLabelText("Correo electrónico")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entrar" })).toHaveAttribute(
      "type",
      "submit",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Iniciar sesión" }),
    ).toBeInTheDocument();
  });

  it("presents the form under a single title, without a second welcome heading", () => {
    renderWithProviders(<Login />);

    const panel = screen.getByRole("region");
    const formHeadings = within(screen.getByRole("main"))
      .getAllByRole("heading")
      .filter((heading) => !panel.contains(heading));
    expect(formHeadings).toHaveLength(1);
    expect(screen.queryByText("Bienvenido de nuevo")).not.toBeInTheDocument();
    expect(screen.queryByText("Acceso al sistema")).not.toBeInTheDocument();
  });

  it("valida el correo al salir del campo y lo enlaza con aria-describedby", async () => {
    const { user } = renderWithProviders(<Login />);
    const email = screen.getByLabelText("Correo electrónico");

    await user.type(email, "no-es-correo");
    await user.tab();

    const error = await screen.findByText("Ingresa un correo electrónico válido.");
    expect(error).toHaveAttribute("role", "alert");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email.getAttribute("aria-describedby")).toBe(error.id);
  });

  it("valida la contraseña corta al salir del campo", async () => {
    const { user } = renderWithProviders(<Login />);
    const password = screen.getByLabelText("Contraseña");

    await user.type(password, "corta");
    await user.tab();

    const error = await screen.findByText(
      "La contraseña debe tener al menos 8 caracteres.",
    );
    expect(error).toHaveAttribute("role", "alert");
    expect(password).toHaveAttribute("aria-invalid", "true");
    expect(password.getAttribute("aria-describedby")).toBe(error.id);
  });

  it("enviar vacío muestra ambos errores y no llama al servidor", async () => {
    vi.mocked(login).mockClear();
    const { user } = renderWithProviders(<Login />);

    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(
      await screen.findByText("Ingresa un correo electrónico válido."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("La contraseña debe tener al menos 8 caracteres."),
    ).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it("mostrar/ocultar contraseña alterna el tipo y aria-pressed", async () => {
    const { user } = renderWithProviders(<Login />);
    const password = screen.getByLabelText("Contraseña");
    const toggle = () =>
      screen.getByRole("button", { name: /(mostrar|ocultar) contraseña/i });

    expect(password).toHaveAttribute("type", "password");
    expect(toggle()).toHaveAttribute("aria-pressed", "false");

    await user.click(toggle());
    expect(password).toHaveAttribute("type", "text");
    expect(toggle()).toHaveAttribute("aria-pressed", "true");

    await user.click(toggle());
    expect(password).toHaveAttribute("type", "password");
  });

  it("mientras envía: botón en espera, campos de solo lectura y un solo envío", async () => {
    let resolveLogin: (value: Awaited<ReturnType<typeof login>>) => void = () => {};
    vi.mocked(login).mockClear();
    vi.mocked(login).mockImplementation(
      () => new Promise((resolve) => (resolveLogin = resolve)),
    );
    const { user } = renderWithProviders(<Login />);

    await user.type(screen.getByLabelText("Correo electrónico"), "ana@fitium.app");
    await user.type(screen.getByLabelText("Contraseña"), "secreto123");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    const pending = await screen.findByRole("button", {
      name: /iniciando sesión/i,
    });
    expect(pending).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("readonly");

    await user.click(pending);
    expect(login).toHaveBeenCalledTimes(1);

    resolveLogin({
      accessToken: "a",
      refreshToken: "r",
      user: { id: "u1", name: "Ana" },
    });
  });

  describe("error del servidor", () => {
    async function failLogin() {
      vi.mocked(login).mockRejectedValue(new Error("boom"));
      const rendered = renderWithProviders(<Login />);
      await rendered.user.type(
        screen.getByLabelText("Correo electrónico"),
        "ana@fitium.app",
      );
      await rendered.user.type(screen.getByLabelText("Contraseña"), "secreto123");
      await rendered.user.click(screen.getByRole("button", { name: "Entrar" }));
      return rendered;
    }

    it("se muestra una sola vez: en la alerta, sin aviso emergente duplicado", async () => {
      const toastError = vi.spyOn(toast, "error").mockImplementation(() => "id");
      await failLogin();

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("No pudimos iniciar sesión");
      expect(alert).toHaveTextContent("Correo o contraseña incorrectos.");
      expect(screen.getAllByRole("alert")).toHaveLength(1);
      expect(toastError).not.toHaveBeenCalled();
      toastError.mockRestore();
    });

    it("devuelve el foco a la contraseña", async () => {
      await failLogin();

      await screen.findByRole("alert");
      expect(screen.getByLabelText("Contraseña")).toHaveFocus();
    });

    it("un nuevo intento limpia el error anterior", async () => {
      const { user } = await failLogin();
      await screen.findByRole("alert");

      vi.mocked(login).mockImplementation(() => new Promise(() => {}));
      await user.click(screen.getByRole("button", { name: "Entrar" }));

      await waitFor(() =>
        expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
      );
    });
  });
});

describe("Login: page structure", () => {
  it("shows the brand in the page header", () => {
    renderWithProviders(<Login />);

    const brand = screen.getByRole("img", { name: "Fierki" });
    expect(brand.closest("header")).not.toBeNull();
    expect(screen.getByRole("main")).not.toContainElement(brand);
  });

  it("lets the user change the theme before signing in", async () => {
    const { user } = renderWithProviders(<Login />);

    await user.click(
      screen.getByRole("button", { name: "Cambiar a modo claro" }),
    );

    expect(localStorage.getItem("fitium-theme")).toBe("light");
    expect(
      screen.getByRole("button", { name: "Cambiar a modo oscuro" }),
    ).toBeInTheDocument();
  });

  it("accompanies the form with the welcome panel", () => {
    renderWithProviders(<Login />);

    expect(
      screen.getByRole("region", {
        name: "Abre la caja y empieza el día",
      }),
    ).toBeInTheDocument();
  });

  it("changing the theme keeps the focus and does not flag the empty email", async () => {
    const { user } = renderWithProviders(<Login />);
    const email = screen.getByLabelText("Correo electrónico");
    expect(email).toHaveFocus();

    await user.click(
      screen.getByRole("button", { name: "Cambiar a modo claro" }),
    );
    await screen.findByRole("button", { name: "Cambiar a modo oscuro" });
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(email).toHaveFocus();
    expect(email).not.toHaveAttribute("aria-invalid");
  });
});

describe("Login: password recovery", () => {
  const UPDATED_MESSAGE =
    "Contraseña actualizada. Ya puedes iniciar sesión con la nueva.";

  function HistoryState() {
    const location = useLocation();
    return (
      <output aria-label="history state">
        {JSON.stringify(location.state)} {location.search}
      </output>
    );
  }

  function renderAfterReset(target = "/login") {
    return renderWithProviders(
      <Routes>
        <Route
          path="/"
          element={
            <Navigate to={target} replace state={{ passwordReset: true }} />
          }
        />
        <Route
          path="/login"
          element={
            <>
              <Login />
              <HistoryState />
            </>
          }
        />
      </Routes>,
    );
  }

  it("links to the forgot password screen", () => {
    renderWithProviders(<Login />);

    expect(
      screen.getByRole("link", { name: "¿Olvidaste tu contraseña?" }),
    ).toHaveAttribute("href", "/olvide-contrasena");
  });

  it("following the link does not flag the empty email first", async () => {
    const { user } = renderWithProviders(<Login />);
    const email = screen.getByLabelText("Correo electrónico");

    await user.click(
      screen.getByRole("link", { name: "¿Olvidaste tu contraseña?" }),
    );
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(email).not.toHaveAttribute("aria-invalid");
  });

  it("confirms the password change after a reset", () => {
    renderAfterReset();

    expect(screen.getByText(UPDATED_MESSAGE)).toBeInTheDocument();
  });

  it("forgets the confirmation in history so a reload does not repeat it", async () => {
    renderAfterReset("/login?next=%2Fcajas");

    await waitFor(() =>
      expect(screen.getByLabelText("history state")).toHaveTextContent(
        "null ?next=%2Fcajas",
      ),
    );
    expect(screen.getByText(UPDATED_MESSAGE)).toBeInTheDocument();
  });

  it("does not show the confirmation on a regular visit", () => {
    renderWithProviders(<Login />);

    expect(screen.queryByText(UPDATED_MESSAGE)).not.toBeInTheDocument();
  });

  it("hides the confirmation once a login attempt fails", async () => {
    vi.mocked(login).mockRejectedValue(new Error("boom"));
    const { user } = renderAfterReset();

    await user.type(screen.getByLabelText("Correo electrónico"), "ana@fitium.app");
    await user.type(screen.getByLabelText("Contraseña"), "secreto123");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    await screen.findByRole("alert");
    expect(screen.queryByText(UPDATED_MESSAGE)).not.toBeInTheDocument();
  });
});
