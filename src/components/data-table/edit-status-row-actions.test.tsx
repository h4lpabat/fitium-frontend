import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { EditStatusRowActions } from "@/components/data-table/edit-status-row-actions";

describe("EditStatusRowActions", () => {
  it("botones de solo icono con nombre descriptivo (UI_RULES 11)", () => {
    render(
      <EditStatusRowActions
        name="Bebidas"
        active
        onEdit={() => undefined}
        onToggleStatus={() => undefined}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Editar Bebidas" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Desactivar Bebidas" }),
    ).toBeInTheDocument();
  });

  it("si está inactiva ofrece activar", () => {
    render(
      <EditStatusRowActions
        name="Bebidas"
        active={false}
        onEdit={() => undefined}
        onToggleStatus={() => undefined}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Activar Bebidas" }),
    ).toBeInTheDocument();
  });

  it("entrega el botón pulsado para devolverle el foco al cerrar el diálogo", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onToggleStatus = vi.fn();
    render(
      <EditStatusRowActions
        name="Bebidas"
        active
        onEdit={onEdit}
        onToggleStatus={onToggleStatus}
      />,
    );

    const edit = screen.getByRole("button", { name: "Editar Bebidas" });
    await user.click(edit);
    expect(onEdit).toHaveBeenCalledWith(edit);

    const toggle = screen.getByRole("button", { name: "Desactivar Bebidas" });
    await user.click(toggle);
    expect(onToggleStatus).toHaveBeenCalledWith(toggle);
  });

  it("cambio de estado bloqueado: aria-disabled (sin disabled nativo), sigue enfocable y no dispara", async () => {
    const user = userEvent.setup();
    const onToggleStatus = vi.fn();
    render(
      <EditStatusRowActions
        name="Bebidas"
        active
        onEdit={() => undefined}
        onToggleStatus={onToggleStatus}
        statusChangeDisabled
      />,
    );

    const toggle = screen.getByRole("button", { name: "Desactivar Bebidas" });
    expect(toggle).not.toBeDisabled();
    expect(toggle).not.toHaveAttribute("disabled");
    expect(toggle).toHaveAttribute("aria-disabled", "true");

    await user.click(toggle);
    expect(onToggleStatus).not.toHaveBeenCalled();

    toggle.focus();
    expect(toggle).toHaveFocus();
  });

  it("ningún botón usa disabled nativo por defecto", () => {
    render(
      <EditStatusRowActions
        name="Bebidas"
        active
        onEdit={() => undefined}
        onToggleStatus={() => undefined}
      />,
    );

    for (const button of screen.getAllByRole("button")) {
      expect(button).not.toHaveAttribute("disabled");
      expect(button).not.toHaveAttribute("aria-disabled");
    }
  });
});
