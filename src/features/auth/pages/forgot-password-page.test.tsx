import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { requestPasswordReset } from "@/features/auth/api/auth.api";
import { buildApiError } from "@/features/auth/test/api-error";
import { renderWithProviders } from "@/shared/test/render";

import { ForgotPasswordPage } from "./forgot-password-page";

vi.mock("@/features/auth/api/auth.api", () => ({
  requestPasswordReset: vi.fn(),
}));

const SENT_MESSAGE =
  "Si el correo está registrado, te enviamos un enlace para restablecer la contraseña. Revisa también la carpeta de spam. El enlace vence en 30 minutos.";

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe("ForgotPasswordPage", () => {
  it("shows the title, the help text and the brand", () => {
    renderWithProviders(<ForgotPasswordPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Recuperar contraseña" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Escribe el correo con el que entras a Fierki y te enviaremos un enlace.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Fierki" })).toBeInTheDocument();
  });

  it("replaces the form with the neutral message and sends only once", async () => {
    let resolveRequest: (value: { message: string }) => void = () => {};
    vi.mocked(requestPasswordReset).mockImplementation(
      () => new Promise((resolve) => (resolveRequest = resolve)),
    );
    const { user } = renderWithProviders(<ForgotPasswordPage />);

    await user.type(screen.getByLabelText("Correo electrónico"), "ana@fitium.app");
    await user.dblClick(screen.getByRole("button", { name: "Enviar enlace" }));
    await user.click(await screen.findByRole("button", { name: "Enviando…" }));
    resolveRequest({ message: "ok" });

    expect(await screen.findByText(SENT_MESSAGE)).toBeInTheDocument();
    expect(requestPasswordReset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert")).toHaveFocus();
    expect(screen.queryByLabelText("Correo electrónico")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver a iniciar sesión" }),
    ).toHaveAttribute("href", "/login");
  });

  it("flags an invalid email when leaving the field", async () => {
    const { user } = renderWithProviders(<ForgotPasswordPage />);

    await user.type(screen.getByLabelText("Correo electrónico"), "no-es-correo");
    await user.tab();

    expect(
      await screen.findByText("Ingresa un correo electrónico válido."),
    ).toBeInTheDocument();
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it("keeps the form and the email after a server error", async () => {
    vi.mocked(requestPasswordReset).mockRejectedValue(
      buildApiError(503, "UNAVAILABLE", "Servicio no disponible."),
    );
    const { user } = renderWithProviders(<ForgotPasswordPage />);

    await user.type(screen.getByLabelText("Correo electrónico"), "ana@fitium.app");
    await user.click(screen.getByRole("button", { name: "Enviar enlace" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Servicio no disponible.",
    );
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue(
      "ana@fitium.app",
    );
  });

  it("leaving through the back link does not flag the empty email first", async () => {
    const { user } = renderWithProviders(<ForgotPasswordPage />);
    const email = screen.getByLabelText("Correo electrónico");
    expect(email).toHaveFocus();

    await user.click(
      screen.getByRole("link", { name: "Volver a iniciar sesión" }),
    );
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(email).not.toHaveAttribute("aria-invalid");
  });
});
