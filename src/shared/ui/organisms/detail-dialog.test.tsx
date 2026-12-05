import { screen, waitFor, within } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { DetailDialog } from "./detail-dialog";

function Harness({
  onEdit,
  onOpenChangeSpy,
}: {
  onEdit?: () => void;
  onOpenChangeSpy?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Ver Proteína
      </button>
      <DetailDialog
        open={open}
        onOpenChange={(next) => {
          onOpenChangeSpy?.(next);
          setOpen(next);
        }}
        title="Detalle del producto"
        description="Consulta la información registrada para este producto."
        summary={<p>Resumen del stock</p>}
        items={[
          { label: "Producto", value: "Proteína" },
          { label: "Stock disponible", value: "12 unidades" },
        ]}
        action={
          onEdit ? (
            <button type="button" onClick={onEdit}>
              Editar producto
            </button>
          ) : undefined
        }
      />
    </>
  );
}

async function openDialog(ui: ReactElement) {
  const view = renderWithProviders(ui);
  await view.user.click(screen.getByRole("button", { name: "Ver Proteína" }));
  const dialog = await screen.findByRole("dialog", {
    name: "Detalle del producto",
  });
  return { ...view, dialog };
}

describe("DetailDialog", () => {
  it("muestra título, descripción y los datos como lista de definiciones", async () => {
    const { dialog } = await openDialog(<Harness />);

    expect(dialog).toHaveAccessibleDescription(
      "Consulta la información registrada para este producto.",
    );
    const list = dialog.querySelector("dl");
    expect(list).not.toBeNull();
    const terms = within(list as HTMLElement).getAllByRole("term");
    const definitions = within(list as HTMLElement).getAllByRole("definition");
    expect(terms.map((t) => t.textContent)).toEqual([
      "Producto",
      "Stock disponible",
    ]);
    expect(definitions.map((d) => d.textContent)).toEqual([
      "Proteína",
      "12 unidades",
    ]);
    expect(dialog).toHaveTextContent("Resumen del stock");
  });

  it("el cuerpo es un único hijo directo desplazable entre cabecera y pie", async () => {
    const { dialog } = await openDialog(<Harness />);

    const slots = Array.from(dialog.children).map((child) =>
      child.getAttribute("data-slot"),
    );
    expect(slots[0]).toBe("dialog-header");
    expect(slots[2]).toBe("dialog-footer");
    expect(dialog.children[1].querySelector("dl")).not.toBeNull();
  });

  it("muestra la acción opcional en el pie", async () => {
    const onEdit = vi.fn();
    const { user, dialog } = await openDialog(<Harness onEdit={onEdit} />);

    const footer = dialog.querySelector('[data-slot="dialog-footer"]');
    const edit = within(footer as HTMLElement).getByRole("button", {
      name: "Editar producto",
    });
    await user.click(edit);
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it("«Cerrar» cierra y devuelve el foco al disparador", async () => {
    const spy = vi.fn();
    const { user, dialog } = await openDialog(
      <Harness onOpenChangeSpy={spy} />,
    );

    const footer = dialog.querySelector('[data-slot="dialog-footer"]');
    await user.click(
      within(footer as HTMLElement).getByRole("button", { name: "Cerrar" }),
    );

    expect(spy).toHaveBeenCalledWith(false);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Ver Proteína" })).toHaveFocus(),
    );
  });
});
