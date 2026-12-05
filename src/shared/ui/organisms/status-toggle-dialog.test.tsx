import { act, screen, waitFor, within } from "@testing-library/react";
import { useEffect, useState, type ReactElement } from "react";
import { AxiosError, AxiosHeaders } from "axios";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionExpiredError, UNCERTAIN_WRITE_MESSAGE } from "@/shared/api/http";
import { renderWithProviders } from "@/shared/test/render";

import {
  StatusToggleDialog,
  type StatusToggleDialogProps,
  type StatusToggleItem,
} from "./status-toggle-dialog";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  }),
}));

const activeCategory: StatusToggleItem = {
  id: "cat-1",
  name: "Suplementos",
  active: true,
};

const inactiveProduct: StatusToggleItem = {
  id: "prod-1",
  name: "Proteína",
  active: false,
};

type HarnessProps = Partial<
  Omit<StatusToggleDialogProps, "open" | "onOpenChange">
> & {
  onOpenChangeSpy?: (open: boolean) => void;
};

function Harness({
  onOpenChangeSpy,
  item: initialItem = activeCategory,
  ...props
}: HarnessProps) {
  const [open, setOpen] = useState(false);
  const [item, setItem] = useState<StatusToggleItem | null>(initialItem);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setItem(initialItem);
          setOpen(true);
        }}
      >
        Acciones de {initialItem?.name}
      </button>
      <StatusToggleDialog
        entity={{ noun: "categoría", gender: "feminine" }}
        descriptions={{
          deactivate:
            "Dejará de aparecer al vender. Los productos asociados se conservan.",
          activate:
            "Volverá a estar disponible para clasificar los productos del inventario.",
        }}
        successDescriptions={{
          deactivate:
            "La categoría dejó de estar disponible para clasificar productos.",
          activate:
            "La categoría volvió a estar disponible para clasificar productos.",
        }}
        queryKey={["categories"]}
        getCurrentStatus={vi.fn().mockResolvedValue(initialItem?.active)}
        toggleStatus={vi.fn().mockResolvedValue({})}
        {...props}
        item={item}
        open={open}
        onOpenChange={(next) => {
          onOpenChangeSpy?.(next);
          setOpen(next);
        }}
      />
    </>
  );
}

async function openDialog(ui: ReactElement) {
  const view = renderWithProviders(ui);
  await view.user.click(screen.getByRole("button", { name: /^Acciones de/ }));
  const dialog = await screen.findByRole("alertdialog");
  return { ...view, dialog };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("StatusToggleDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("al desactivar muestra el copy con género y el botón en variante destructive", async () => {
    const { dialog } = await openDialog(<Harness />);

    expect(dialog).toHaveAccessibleName("Desactivar categoría");
    expect(dialog).toHaveAccessibleDescription(
      "Dejará de aparecer al vender. Los productos asociados se conservan.",
    );
    expect(dialog).toHaveTextContent(
      "¿Seguro que deseas desactivar la categoría Suplementos?",
    );
    const action = within(dialog).getByRole("button", { name: "Desactivar" });
    expect(action).toHaveAttribute("data-variant", "destructive");
  });

  it("al activar usa la variante por defecto y el artículo masculino", async () => {
    const { dialog } = await openDialog(
      <Harness
        item={inactiveProduct}
        entity={{ noun: "producto", gender: "masculine" }}
      />,
    );

    expect(dialog).toHaveAccessibleName("Activar producto");
    expect(dialog).toHaveTextContent(
      "¿Seguro que deseas activar el producto Proteína?",
    );
    const action = within(dialog).getByRole("button", { name: "Activar" });
    expect(action).toHaveAttribute("data-variant", "default");
  });

  it("confirma con una sola llamada aunque se pulse dos veces, avisa y cierra", async () => {
    const toggleStatus = vi.fn().mockResolvedValue({});
    const spy = vi.fn();
    const { user, dialog, queryClient } = await openDialog(
      <Harness toggleStatus={toggleStatus} onOpenChangeSpy={spy} />,
    );
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    const action = within(dialog).getByRole("button", { name: "Desactivar" });
    await user.dblClick(action);

    await waitFor(() => expect(spy).toHaveBeenCalledWith(false));
    expect(toggleStatus).toHaveBeenCalledTimes(1);
    expect(toggleStatus).toHaveBeenCalledWith("cat-1");
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["categories"] });
    expect(toast.success).toHaveBeenCalledWith("Categoría desactivada", {
      description:
        "La categoría dejó de estar disponible para clasificar productos.",
    });
  });

  it("no envía nada si el elemento ya estaba en el estado deseado", async () => {
    const toggleStatus = vi.fn().mockResolvedValue({});
    const spy = vi.fn();
    const { user, dialog } = await openDialog(
      <Harness
        toggleStatus={toggleStatus}
        getCurrentStatus={vi.fn().mockResolvedValue(false)}
        onOpenChangeSpy={spy}
      />,
    );

    await user.click(within(dialog).getByRole("button", { name: "Desactivar" }));

    await waitFor(() => expect(spy).toHaveBeenCalledWith(false));
    expect(toggleStatus).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith(
      "Esta categoría ya estaba desactivada",
      { description: "No se hizo ningún cambio y la lista se actualizó." },
    );
  });

  it("si el elemento ya no existe, no envía nada y avisa", async () => {
    const toggleStatus = vi.fn();
    const { user, dialog } = await openDialog(
      <Harness
        item={inactiveProduct}
        entity={{ noun: "producto", gender: "masculine" }}
        toggleStatus={toggleStatus}
        getCurrentStatus={vi.fn().mockResolvedValue(null)}
      />,
    );

    await user.click(within(dialog).getByRole("button", { name: "Activar" }));

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith("Este producto ya no existe", {
        description: "No se hizo ningún cambio y la lista se actualizó.",
      }),
    );
    expect(toggleStatus).not.toHaveBeenCalled();
  });

  it("mientras se envía, Cancelar y Esc no cierran y el botón indica que guarda", async () => {
    const pending = deferred<unknown>();
    const spy = vi.fn();
    const { user, dialog } = await openDialog(
      <Harness
        toggleStatus={vi.fn(() => pending.promise)}
        onOpenChangeSpy={spy}
      />,
    );

    await user.click(within(dialog).getByRole("button", { name: "Desactivar" }));

    const busy = await within(dialog).findByRole("button", {
      name: "Guardando…",
    });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    const cancel = within(dialog).getByRole("button", { name: "Cancelar" });
    expect(cancel).toHaveAttribute("aria-disabled", "true");

    await user.click(cancel);
    await user.keyboard("{Escape}");

    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();

    pending.resolve({});
    await waitFor(() => expect(spy).toHaveBeenCalledWith(false));
  });

  it("si falla, muestra el error dentro del diálogo (sin toast duplicado) y sigue abierto", async () => {
    const { user, dialog } = await openDialog(
      <Harness
        toggleStatus={vi.fn().mockRejectedValue(new Error("boom"))}
        getErrorMessage={() => "La categoría tiene productos activos."}
      />,
    );

    await user.click(within(dialog).getByRole("button", { name: "Desactivar" }));

    const alert = await within(dialog).findByRole("alert");
    expect(alert).toHaveTextContent("No pudimos cambiar el estado");
    expect(alert).toHaveTextContent("La categoría tiene productos activos.");
    expect(toast.error).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("con sesión expirada no muestra ningún error dentro del diálogo", async () => {
    const toggleStatus = vi.fn().mockRejectedValue(new SessionExpiredError());
    const { user, dialog } = await openDialog(
      <Harness toggleStatus={toggleStatus} />,
    );

    await user.click(within(dialog).getByRole("button", { name: "Desactivar" }));

    await waitFor(() => expect(toggleStatus).toHaveBeenCalledTimes(1));
    await within(dialog).findByRole("button", { name: "Desactivar" });
    expect(within(dialog).queryByRole("alert")).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("ante una escritura incierta avisa «no sabemos si se guardó» y refresca la lista", async () => {
    const config = {
      method: "post",
      url: "/categories/cat-1/change-status",
      headers: new AxiosHeaders(),
    };
    const toggleStatus = vi
      .fn()
      .mockRejectedValue(new AxiosError("timeout", "ECONNABORTED", config));
    const { user, dialog, queryClient } = await openDialog(
      <Harness toggleStatus={toggleStatus} />,
    );
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");

    await user.click(within(dialog).getByRole("button", { name: "Desactivar" }));

    const alert = await within(dialog).findByRole("alert");
    expect(alert).toHaveTextContent(UNCERTAIN_WRITE_MESSAGE);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["categories"] });
  });

  it("conserva el nombre si la página borra el elemento antes de terminar de cerrar", async () => {
    let clearItem: () => void = () => {};
    function ClearingHarness() {
      const [item, setItem] = useState<StatusToggleItem | null>(activeCategory);
      useEffect(() => {
        clearItem = () => setItem(null);
      }, []);
      return (
        <StatusToggleDialog
          open
          onOpenChange={() => {}}
          item={item}
          entity={{ noun: "categoría", gender: "feminine" }}
          descriptions={{ deactivate: "d", activate: "a" }}
          successDescriptions={{ deactivate: "d", activate: "a" }}
          queryKey={["categories"]}
          getCurrentStatus={vi.fn()}
          toggleStatus={vi.fn()}
        />
      );
    }

    renderWithProviders(<ClearingHarness />);
    const dialog = await screen.findByRole("alertdialog");
    act(() => clearItem());

    expect(dialog).toHaveTextContent(
      "¿Seguro que deseas desactivar la categoría Suplementos?",
    );
    expect(dialog).toHaveAccessibleName("Desactivar categoría");
  });

  it("al cerrar devuelve el foco al disparador", async () => {
    const { user, dialog } = await openDialog(<Harness />);

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Acciones de Suplementos" }),
      ).toHaveFocus(),
    );
  });

  it("usa returnFocusTo cuando el disparador real no es el elemento enfocado", async () => {
    function RefHarness() {
      const [open, setOpen] = useState(false);
      const [menuTrigger, setMenuTrigger] = useState<HTMLElement | null>(null);
      return (
        <>
          <button type="button" ref={setMenuTrigger}>
            Menú de Suplementos
          </button>
          <button type="button" onClick={() => setOpen(true)}>
            Cambiar estado
          </button>
          <StatusToggleDialog
            open={open}
            onOpenChange={setOpen}
            item={activeCategory}
            entity={{ noun: "categoría", gender: "feminine" }}
            descriptions={{ deactivate: "d", activate: "a" }}
            successDescriptions={{ deactivate: "d", activate: "a" }}
            queryKey={["categories"]}
            getCurrentStatus={vi.fn()}
            toggleStatus={vi.fn()}
            returnFocusTo={menuTrigger}
          />
        </>
      );
    }

    const { user } = renderWithProviders(<RefHarness />);
    await user.click(screen.getByRole("button", { name: "Cambiar estado" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Menú de Suplementos" }),
      ).toHaveFocus(),
    );
  });
});
