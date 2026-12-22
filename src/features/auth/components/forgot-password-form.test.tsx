import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { ForgotPasswordForm } from "./forgot-password-form";

function renderForm(isPending = false, errorMessage: string | null = null) {
  const handleFormSubmit = vi.fn((event) => event.preventDefault());
  const rendered = renderWithProviders(
    <ForgotPasswordForm
      register={(name) => ({ name, onChange: vi.fn(), onBlur: vi.fn(), ref: vi.fn() })}
      errors={{ email: { type: "custom", message: "Correo inválido" } }}
      isPending={isPending}
      errorMessage={errorMessage}
      onFormSubmit={handleFormSubmit}
    />,
  );
  return { ...rendered, handleFormSubmit };
}

describe("ForgotPasswordForm", () => {
  it("links the label and the error to the email field", () => {
    renderForm();

    const email = screen.getByLabelText("Correo electrónico");
    expect(email).toHaveAttribute("type", "email");
    expect(email).toHaveAccessibleDescription("Correo inválido");
    expect(
      screen.getByRole("link", { name: "Volver a iniciar sesión" }),
    ).toHaveAttribute("href", "/login");
  });

  it("blocks new submissions while sending", async () => {
    const { user, handleFormSubmit } = renderForm(true);

    await user.click(screen.getByRole("button", { name: "Enviando…" }));

    expect(handleFormSubmit).not.toHaveBeenCalled();
  });

  it("shows the server error", () => {
    renderForm(false, "Sin conexión.");

    expect(screen.getByText("Sin conexión.")).toBeInTheDocument();
  });
});
