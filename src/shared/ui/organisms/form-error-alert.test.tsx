import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";

describe("FormErrorAlert", () => {
  it("no renderiza nada sin error ni mensaje", () => {
    const { container } = render(
      <FormErrorAlert title="No se pudo guardar" error={null} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("muestra un mensaje directo (setError('root.server'))", () => {
    render(
      <FormErrorAlert
        title="No se pudo abrir la caja"
        message="Ya hay una caja abierta."
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("No se pudo abrir la caja");
    expect(alert).toHaveTextContent("Ya hay una caja abierta.");
    expect(alert).toHaveAttribute("data-variant", "destructive");
  });

  it("traduce el error de la mutación con getApiErrorMessage", () => {
    render(
      <FormErrorAlert
        title="No se pudo guardar"
        error={new Error("El nombre ya existe")}
        fallback="Inténtalo de nuevo."
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("El nombre ya existe");
  });

  it("usa el fallback cuando el error no trae mensaje útil", () => {
    render(
      <FormErrorAlert
        title="No se pudo guardar"
        error={{ unexpected: true }}
        fallback="Verifica los datos e inténtalo de nuevo."
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Verifica los datos e inténtalo de nuevo.",
    );
  });

  it("el mensaje directo tiene prioridad sobre el error", () => {
    render(
      <FormErrorAlert
        title="No se pudo guardar"
        error={new Error("técnico")}
        message="Mensaje para el usuario"
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Mensaje para el usuario");
    expect(alert).not.toHaveTextContent("técnico");
  });

  it("el icono es decorativo", () => {
    render(<FormErrorAlert title="No se pudo guardar" message="Error" />);

    expect(
      screen.getByRole("alert").querySelector("svg"),
    ).toHaveAttribute("aria-hidden", "true");
  });
});
