import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { InvalidResetLinkNotice } from "./invalid-reset-link-notice";

describe("InvalidResetLinkNotice", () => {
  it("explains the problem and offers a new link", () => {
    renderWithProviders(<InvalidResetLinkNotice />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "El enlace no es válido o ya venció",
    );
    expect(
      screen.getByRole("link", { name: "Pedir un enlace nuevo" }),
    ).toHaveAttribute("href", "/olvide-contrasena");
    expect(
      screen.getByRole("link", { name: "Volver a iniciar sesión" }),
    ).toHaveAttribute("href", "/login");
  });

  it("tells a user whose password may already have changed to log in", () => {
    renderWithProviders(<InvalidResetLinkNotice />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Si ya cambiaste la contraseña con este enlace, inicia sesión con la nueva.",
    );
  });
});
