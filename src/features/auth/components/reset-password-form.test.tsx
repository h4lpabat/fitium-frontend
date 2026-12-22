import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { ResetPasswordForm } from "./reset-password-form";

function renderForm(isPending = false) {
  return renderWithProviders(
    <ResetPasswordForm
      register={(name) => ({ name, onChange: vi.fn(), onBlur: vi.fn(), ref: vi.fn() })}
      errors={{}}
      isPending={isPending}
      errorMessage={null}
      onFormSubmit={vi.fn()}
    />,
  );
}

describe("ResetPasswordForm", () => {
  it("labels both new-password fields", () => {
    renderForm();

    for (const label of ["Nueva contraseña", "Confirmar contraseña"]) {
      expect(screen.getByLabelText(label)).toHaveAttribute("type", "password");
      expect(screen.getByLabelText(label)).toHaveAttribute(
        "autocomplete",
        "new-password",
      );
    }
    expect(
      screen.getByRole("button", { name: "Guardar contraseña" }),
    ).toBeInTheDocument();
  });

  it("shows the pending label and locks the fields while saving", () => {
    renderForm(true);

    expect(screen.getByRole("button", { name: "Guardando…" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByLabelText("Nueva contraseña")).toHaveAttribute("readonly");
  });

  it("shows both passwords with a single toggle", async () => {
    const { user } = renderForm();

    await user.click(
      screen.getAllByRole("button", { name: "Mostrar contraseña" })[0],
    );

    expect(screen.getByLabelText("Confirmar contraseña")).toHaveAttribute(
      "type",
      "text",
    );
  });
});
