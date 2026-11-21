import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/render";

import { Login } from "./login";

vi.mock("@/api/auth.api", () => ({
  login: vi.fn(),
  getLoginErrorMessage: vi.fn(() => "error"),
}));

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
});
