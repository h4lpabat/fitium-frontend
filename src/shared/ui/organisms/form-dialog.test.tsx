import { screen, waitFor, within } from "@testing-library/react";
import { useState, type FormEvent, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { FormDialog, type FormDialogProps } from "./form-dialog";

type HarnessProps = Partial<
  Omit<FormDialogProps, "open" | "onOpenChange" | "children">
> & {
  onOpenChangeSpy?: (open: boolean) => void;
  initialOpen?: boolean;
};

function Harness({
  onOpenChangeSpy,
  initialOpen = false,
  ...props
}: HarnessProps) {
  const [open, setOpen] = useState(initialOpen);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Editar Suplementos
      </button>
      <FormDialog
        title="Editar categoría"
        description="Cambia el nombre con el que se muestra esta categoría."
        formId="category-edit-form"
        submitLabel="Guardar cambios"
        errorTitle="No pudimos editar la categoría"
        pending={false}
        onSubmit={(event) => event.preventDefault()}
        {...props}
        open={open}
        onOpenChange={(next) => {
          onOpenChangeSpy?.(next);
          setOpen(next);
        }}
      >
        <label htmlFor="name">Nombre de la categoría</label>
        <input id="name" defaultValue="Suplementos" />
      </FormDialog>
    </>
  );
}

async function openDialog(ui: ReactElement) {
  const view = renderWithProviders(ui);
  await view.user.click(
    screen.getByRole("button", { name: "Editar Suplementos" }),
  );
  await screen.findByRole("dialog", { name: "Editar categoría" });
  return view;
}

describe("FormDialog", () => {
  it("muestra título, descripción, el formulario con id y el botón de envío ligado a él", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    const { user } = await openDialog(<Harness onSubmit={onSubmit} />);

    const dialog = screen.getByRole("dialog", { name: "Editar categoría" });
    expect(dialog).toHaveAccessibleDescription(
      "Cambia el nombre con el que se muestra esta categoría.",
    );
    expect(dialog.querySelector("form#category-edit-form")).not.toBeNull();

    const submit = within(dialog).getByRole("button", {
      name: "Guardar cambios",
    });
    expect(submit).toHaveAttribute("form", "category-edit-form");
    expect(submit).toHaveAttribute("type", "submit");

    await user.click(submit);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("el cuerpo del formulario es hijo directo del contenido (región desplazable) y usa el tamaño de formulario", async () => {
    await openDialog(<Harness />);

    const dialog = screen.getByRole("dialog");
    const form = dialog.querySelector("form");
    expect(form?.parentElement).toBe(dialog);
    expect(dialog).toHaveAttribute("data-size", "default");
    expect(dialog.className).toContain("data-[size=default]:sm:max-w-lg");
  });

  it("muestra el error del servidor con FormErrorAlert", async () => {
    await openDialog(
      <Harness errorMessage="Ya existe una categoría con ese nombre." />,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("No pudimos editar la categoría");
    expect(alert).toHaveTextContent("Ya existe una categoría con ese nombre.");
  });

  it("mientras guarda, Cancelar está bloqueado y no cierra", async () => {
    const spy = vi.fn();
    const { user } = await openDialog(
      <Harness pending onOpenChangeSpy={spy} />,
    );

    const cancel = screen.getByRole("button", { name: "Cancelar" });
    expect(cancel).toHaveAttribute("aria-disabled", "true");

    await user.click(cancel);

    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("mientras guarda, Esc y el botón Cerrar no cierran", async () => {
    const spy = vi.fn();
    const { user } = await openDialog(
      <Harness pending onOpenChangeSpy={spy} />,
    );

    await user.keyboard("{Escape}");
    const close = screen.getByRole("button", { name: "Cerrar" });
    expect(close).toHaveAttribute("aria-disabled", "true");
    await user.click(close);

    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("mientras guarda, un clic fuera no cierra", async () => {
    const spy = vi.fn();
    const { user } = await openDialog(
      <Harness pending onOpenChangeSpy={spy} />,
    );

    const overlay = document.querySelector('[data-slot="dialog-overlay"]');
    expect(overlay).not.toBeNull();
    await user.click(overlay as Element);

    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("sin cambios, Cancelar cierra sin pedir confirmación", async () => {
    const spy = vi.fn();
    const { user } = await openDialog(<Harness onOpenChangeSpy={spy} />);

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith(false);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("con cambios, Esc pide confirmación y «Seguir editando» mantiene el formulario abierto", async () => {
    const spy = vi.fn();
    const { user } = await openDialog(
      <Harness isDirty onOpenChangeSpy={spy} />,
    );

    await user.keyboard("{Escape}");

    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Descartar los cambios?",
    });
    expect(confirm).toHaveAccessibleDescription(
      "Tienes cambios sin guardar. Si cierras ahora, se perderán.",
    );
    expect(spy).not.toHaveBeenCalled();

    await user.click(
      within(confirm).getByRole("button", { name: "Seguir editando" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(spy).not.toHaveBeenCalled();
    expect(
      screen.getByRole("dialog", { name: "Editar categoría" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre de la categoría")).toHaveValue(
      "Suplementos",
    );
    // El foco vuelve al formulario, no se pierde en <body> ni sale del diálogo.
    await waitFor(() =>
      expect(
        screen.getByRole("dialog", { name: "Editar categoría" }),
      ).toContainElement(document.activeElement as HTMLElement),
    );
    expect(document.activeElement).not.toBe(document.body);
  });

  it("con cambios, Cancelar pide confirmación y «Descartar cambios» cierra", async () => {
    const spy = vi.fn();
    const { user } = await openDialog(
      <Harness isDirty onOpenChangeSpy={spy} />,
    );

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    const confirm = await screen.findByRole("alertdialog");
    await user.click(
      within(confirm).getByRole("button", { name: "Descartar cambios" }),
    );

    expect(spy).toHaveBeenCalledWith(false);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    // Tras descartar, el foco vuelve al botón que abrió el diálogo.
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Editar Suplementos" }),
      ).toHaveFocus(),
    );
  });

  it("onClosed se llama cada vez que el diálogo pasa de abierto a cerrado", async () => {
    const onClosed = vi.fn();
    const { user } = await openDialog(<Harness onClosed={onClosed} />);
    expect(onClosed).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1));
  });

  it("al cerrar devuelve el foco al disparador", async () => {
    const { user } = await openDialog(<Harness />);

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Editar Suplementos" }),
      ).toHaveFocus(),
    );
  });

  it("si el disparador desapareció, el foco va al destino de reserva", async () => {
    function RemovingHarness() {
      const [open, setOpen] = useState(false);
      const [showTrigger, setShowTrigger] = useState(true);
      return (
        <>
          <button type="button" id="reserva">
            Nueva categoría
          </button>
          {showTrigger ? (
            <button type="button" onClick={() => setOpen(true)}>
              Editar Suplementos
            </button>
          ) : null}
          <FormDialog
            open={open}
            onOpenChange={setOpen}
            title="Editar categoría"
            description="Cambia el nombre."
            formId="f"
            submitLabel="Guardar cambios"
            errorTitle="Error"
            pending={false}
            fallbackFocus={() => document.getElementById("reserva")}
            onSubmit={(event) => {
              event.preventDefault();
              setShowTrigger(false);
              setOpen(false);
            }}
          >
            <input aria-label="Nombre" />
          </FormDialog>
        </>
      );
    }

    const { user } = renderWithProviders(<RemovingHarness />);
    await user.click(screen.getByRole("button", { name: "Editar Suplementos" }));
    await user.click(
      await screen.findByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Nueva categoría" }),
      ).toHaveFocus(),
    );
  });
});
