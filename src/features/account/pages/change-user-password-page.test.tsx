import { screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { changePassword, logout } from "@/features/auth/api/auth.api";
import { UNCERTAIN_WRITE_MESSAGE } from "@/shared/api/http";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { renderWithProviders } from "@/shared/test/render";

import { ChangeUserPassword } from "./change-user-password-page";

vi.mock("@/features/auth/api/auth.api", () => ({
  changePassword: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const changePasswordMock = vi.mocked(changePassword);
const logoutMock = vi.mocked(logout);

function Page() {
  return <ChangeUserPassword />;
}

function signIn() {
  useAuthStore.setState({
    accessToken: "a",
    refreshToken: "r",
    user: { id: "u-1", name: "Ana" } as never,
    sessionUpdatedAt: 1,
    endReason: null,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  useAuthStore.setState({
    accessToken: null,
    refreshToken: null,
    user: null,
    sessionUpdatedAt: 0,
    endReason: null,
  });
  logoutMock.mockImplementation(async () => {
    useAuthStore.getState().clearSession(null);
  });
});

async function fill(
  user: ReturnType<typeof renderWithProviders>["user"],
  values: { current?: string; next?: string; confirm?: string },
) {
  if (values.current !== undefined)
    await user.type(screen.getByLabelText("Contraseña actual"), values.current);
  if (values.next !== undefined)
    await user.type(screen.getByLabelText("Contraseña nueva"), values.next);
  if (values.confirm !== undefined)
    await user.type(
      screen.getByLabelText("Confirmar contraseña nueva"),
      values.confirm,
    );
}

const submit = () => screen.getByRole("button", { name: /Cambiar contraseña/ });
const toggles = () =>
  screen.getAllByRole("button", { name: /(Mostrar|Ocultar) contraseñas?/ });

describe("ChangeUserPassword", () => {
  it("sin sesión muestra el CTA a /login y no el formulario", () => {
    renderWithProviders(<Page />);

    expect(
      screen.getByRole("link", { name: "Iniciar sesión" }),
    ).toHaveAttribute("href", "/login");
    expect(screen.queryByLabelText("Contraseña actual")).not.toBeInTheDocument();
  });

  it("los tres campos usan autoComplete correcto y empiezan ocultos", () => {
    signIn();
    renderWithProviders(<Page />);

    const current = screen.getByLabelText("Contraseña actual");
    expect(current).toHaveAttribute("autocomplete", "current-password");
    expect(current).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("Contraseña nueva")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
    expect(
      screen.getByLabelText("Confirmar contraseña nueva"),
    ).toHaveAttribute("type", "password");
  });

  it("mostrar/ocultar alterna las tres contraseñas a la vez", async () => {
    signIn();
    const { user } = renderWithProviders(<Page />);
    const inputs = () => [
      screen.getByLabelText("Contraseña actual"),
      screen.getByLabelText("Contraseña nueva"),
      screen.getByLabelText("Confirmar contraseña nueva"),
    ];

    await user.click(toggles()[0]);
    inputs().forEach((i) => expect(i).toHaveAttribute("type", "text"));

    await user.click(toggles()[0]);
    inputs().forEach((i) => expect(i).toHaveAttribute("type", "password"));
  });

  it("valida mínimo 8 al salir del campo (onBlur)", async () => {
    signIn();
    const { user } = renderWithProviders(<Page />);

    await fill(user, { current: "corta" });
    await user.tab();

    expect(
      await screen.findByText(
        "La contraseña actual debe tener al menos 8 caracteres.",
      ),
    ).toBeInTheDocument();
  });

  it("tras un envío fallido, revalida al escribir: el error desaparece al corregir", async () => {
    signIn();
    const { user } = renderWithProviders(<Page />);

    await fill(user, { current: "corta" });
    await user.click(submit());
    await screen.findByText(/La contraseña actual debe tener al menos 8/);

    await user.type(screen.getByLabelText("Contraseña actual"), "12345");
    await waitFor(() =>
      expect(screen.queryByText(/La contraseña actual debe tener al menos 8/)).not.toBeInTheDocument(),
    );
  });

  it("la nueva no puede ser igual a la actual", async () => {
    signIn();
    const { user } = renderWithProviders(<Page />);

    await fill(user, { current: "abcdefgh", next: "abcdefgh", confirm: "abcdefgh" });
    await user.click(submit());

    expect(
      await screen.findByText(
        "La nueva contraseña no puede ser igual a la actual",
      ),
    ).toBeInTheDocument();
    expect(changePasswordMock).not.toHaveBeenCalled();
  });

  it("la confirmación debe coincidir", async () => {
    signIn();
    const { user } = renderWithProviders(<Page />);

    await fill(user, { current: "abcdefgh", next: "nueva1234", confirm: "otra12345" });
    await user.click(submit());

    expect(
      await screen.findByText("Las contraseñas nuevas no coinciden"),
    ).toBeInTheDocument();
    expect(changePasswordMock).not.toHaveBeenCalled();
  });

  it("envía id, actual y nueva", async () => {
    signIn();
    changePasswordMock.mockResolvedValue(null);
    const { user } = renderWithProviders(<Page />);

    await fill(user, { current: "abcdefgh", next: "nueva1234", confirm: "nueva1234" });
    await user.click(submit());

    await waitFor(() =>
      expect(changePasswordMock).toHaveBeenCalledWith(
        "u-1",
        "abcdefgh",
        "nueva1234",
      ),
    );
  });

  it("error: alerta destructiva con el mensaje y foco en la contraseña actual", async () => {
    signIn();
    changePasswordMock.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<Page />);

    await fill(user, { current: "abcdefgh", next: "nueva1234", confirm: "nueva1234" });
    await user.click(submit());

    expect(
      await screen.findByText("No pudimos cambiar la contraseña"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText("Contraseña actual")).toHaveFocus(),
    );
    expect(logoutMock).not.toHaveBeenCalled();
  });

  it("un solo canal de error: sin toast de error cuando hay alerta (A)", async () => {
    signIn();
    changePasswordMock.mockRejectedValue(new Error("boom"));
    const { user } = renderWithProviders(<Page />);

    await fill(user, { current: "abcdefgh", next: "nueva1234", confirm: "nueva1234" });
    await user.click(submit());
    await screen.findByText("No pudimos cambiar la contraseña");

    expect(toast.error).not.toHaveBeenCalled();
    expect(toast.warning).not.toHaveBeenCalled();
  });

  it("escritura incierta: dice que no sabemos si se guardó", async () => {
    signIn();
    changePasswordMock.mockRejectedValue(new Error(UNCERTAIN_WRITE_MESSAGE));
    const { user } = renderWithProviders(<Page />);

    await fill(user, { current: "abcdefgh", next: "nueva1234", confirm: "nueva1234" });
    await user.click(submit());

    expect(
      await screen.findByText(/no sabemos si se guardó/),
    ).toBeInTheDocument();
  });

  it("éxito: aviso role=alert que sigue visible y botón para ir a iniciar sesión (B)", async () => {
    signIn();
    changePasswordMock.mockResolvedValue(null);
    const { user } = renderWithProviders(<Page />, {
      route: "/mi-cuenta/contrasena",
      path: "/mi-cuenta/contrasena",
    });

    await fill(user, { current: "abcdefgh", next: "nueva1234", confirm: "nueva1234" });
    await user.click(submit());

    const message = await screen.findByText(
      /Tu contraseña se actualizó correctamente/,
    );
    expect(message.closest("[data-slot=alert]")).toHaveAttribute(
      "role",
      "alert",
    );
    // No se navega solo: el mensaje se puede leer.
    expect(screen.queryByTestId("other-route")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Ir a iniciar sesión" }),
    );
    await waitFor(() => expect(logoutMock).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByTestId("other-route")).toBeInTheDocument(),
    );
    expect(useAuthStore.getState().user).toBeNull();
  });
});
