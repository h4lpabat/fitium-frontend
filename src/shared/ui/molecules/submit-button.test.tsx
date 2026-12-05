import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Save } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { SubmitButton } from "@/shared/ui/molecules/submit-button";

function renderInForm(ui: React.ReactElement) {
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
  render(
    <form aria-label="Formulario" onSubmit={onSubmit}>
      <input aria-label="Nombre" />
      {ui}
    </form>,
  );

  return { onSubmit, user: userEvent.setup() };
}

describe("SubmitButton (M7)", () => {
  it("con pending se ve atenuado y sin cursor de acción", () => {
    renderInForm(<SubmitButton pending label="Guardar" />);

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button.className).toContain("aria-disabled:opacity-50");
    expect(button.className).toContain("aria-disabled:cursor-not-allowed");
  });
});

describe("SubmitButton", () => {
  it("es type=submit con la variante principal (default) por defecto", () => {
    renderInForm(<SubmitButton pending={false} label="Guardar cambios" />);

    const button = screen.getByRole("button", { name: "Guardar cambios" });
    expect(button).toHaveAttribute("type", "submit");
    expect(button).toHaveAttribute("data-variant", "default");
    expect(button).toHaveClass("bg-primary");
    expect(button).not.toHaveAttribute("aria-disabled");
  });

  it("muestra el icono decorativo cuando no está pendiente", () => {
    renderInForm(
      <SubmitButton pending={false} label="Guardar" icon={Save} />,
    );

    const svg = screen.getByRole("button", { name: "Guardar" }).querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).not.toHaveClass("animate-spin");
  });

  it('pendiente: spinner + "Guardando…" y aria-disabled sin perder el foco', () => {
    renderInForm(
      <SubmitButton pending label="Guardar" icon={Save} />,
    );

    const button = screen.getByRole("button", { name: "Guardando…" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAttribute("aria-busy", "true");
    // No se usa `disabled`: el foco no cae al <body> mientras se guarda.
    expect(button).toBeEnabled();
    expect(button.querySelector("svg")).toHaveClass("animate-spin");
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("admite un texto pendiente propio", () => {
    renderInForm(
      <SubmitButton pending label="Abrir caja" pendingLabel="Abriendo caja…" />,
    );

    expect(
      screen.getByRole("button", { name: "Abriendo caja…" }),
    ).toBeInTheDocument();
  });

  it("evita el doble envío: con pending, ni el clic ni Enter envían", async () => {
    const { onSubmit, user } = renderInForm(
      <SubmitButton pending label="Guardar" />,
    );

    await user.click(screen.getByRole("button", { name: "Guardando…" }));
    await user.type(screen.getByLabelText("Nombre"), "Ana{Enter}");

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("sin pending, el clic envía el formulario una vez", async () => {
    const { onSubmit, user } = renderInForm(
      <SubmitButton pending={false} label="Guardar" />,
    );

    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("disabled deshabilita de verdad (p. ej. faltan datos)", () => {
    renderInForm(<SubmitButton pending={false} disabled label="Guardar" />);

    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("respeta variant, size y form", () => {
    render(
      <SubmitButton
        pending={false}
        label="Guardar"
        variant="default"
        size="lg"
        form="product-form"
      />,
    );

    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toHaveAttribute("data-variant", "default");
    expect(button).toHaveAttribute("data-size", "lg");
    expect(button).toHaveAttribute("form", "product-form");
  });

  it("llama al onClick propio solo cuando no está pendiente", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <SubmitButton pending label="Guardar" onClick={onClick} />,
    );

    await user.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();

    rerender(<SubmitButton pending={false} label="Guardar" onClick={onClick} />);
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
