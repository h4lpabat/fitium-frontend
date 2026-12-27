import { act, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { CustomerList } from "./customer-list-page";

const {
  getCustomers,
  getCustomerById,
  changeStatusCustomer,
  createCustomer,
  editCustomer,
  toast,
} = vi.hoisted(() => ({
  getCustomers: vi.fn(),
  getCustomerById: vi.fn(),
  changeStatusCustomer: vi.fn(),
  createCustomer: vi.fn(),
  editCustomer: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomers,
  getCustomerById,
  changeStatusCustomer,
  createCustomer,
  editCustomer,
  getCustomerErrorMessage: (_e: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

type User = ReturnType<typeof renderWithProviders>["user"];

const lucia = {
  id: "cus-1",
  firstName: "Lucía",
  lastName: "Fernández",
  email: "lucia@fitium.app",
  phone: "3001234567",
  status: true,
};

const catalog = [
  lucia,
  {
    id: "cus-2",
    firstName: "Carlos",
    lastName: "Ramírez",
    email: null,
    phone: "3109876543",
    status: false,
  },
  {
    id: "cus-3",
    firstName: "Ana",
    lastName: "Torres",
    email: "ana@fitium.app",
    phone: null,
    status: true,
  },
];

/** Nombres de la columna «Cliente» en el orden en que se ven. */
function visibleNames() {
  const table = screen.getByRole("table");
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => {
      const cell = within(row).getAllByRole("cell")[0];
      return cell.querySelector("p")?.textContent ?? cell.textContent;
    });
}

function getStatusFilter() {
  return screen.getByRole("group", { name: "Filtrar por estado" });
}

/** Opens the «⋯» menu of a row and returns its button and the menu. */
async function openRowMenu(user: User, name: string) {
  const button = await screen.findByRole("button", {
    name: `Más acciones para ${name}`,
  });
  await user.click(button);
  return { button, menu: await screen.findByRole("menu") };
}

async function chooseRowAction(user: User, name: string, action: string) {
  const { button, menu } = await openRowMenu(user, name);
  await user.click(within(menu).getByRole("menuitem", { name: action }));
  return button;
}

async function openCreateDialog(user: User) {
  await user.click(
    await screen.findByRole("button", { name: "Nuevo cliente" }),
  );
  return screen.findByRole("dialog", { name: "Nuevo cliente" });
}

async function openEditDialog(user: User, name: string) {
  const button = await screen.findByRole("button", { name: `Editar ${name}` });
  await user.click(button);
  const dialog = await screen.findByRole("dialog", { name: "Editar cliente" });
  return { button, dialog };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("CustomerList - lista", () => {
  beforeEach(() => {
    getCustomers.mockResolvedValue(catalog);
  });

  it("muestra cada cliente con su estado y contacto, y el título accesible de la tabla", async () => {
    renderWithProviders(<CustomerList />);

    expect(
      await screen.findByRole("table", { name: "Listado de clientes" }),
    ).toBeInTheDocument();
    expect(visibleNames()).toEqual([
      "Ana Torres",
      "Carlos Ramírez",
      "Lucía Fernández",
    ]);

    const carlos = screen.getByRole("row", { name: /Carlos Ramírez/ });
    expect(within(carlos).getByText("Inactivo")).toBeInTheDocument();
    expect(
      within(carlos).getByRole("button", { name: "Editar Carlos Ramírez" }),
    ).toBeInTheDocument();

    const lucia = screen.getByRole("row", { name: /Lucía Fernández/ });
    expect(
      within(lucia).getByRole("link", { name: "Lucía Fernández" }),
    ).toHaveAttribute("href", "/clientes/cus-1");
    expect(
      screen.getByRole("heading", { name: "Listado de clientes" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nuevo cliente" }),
    ).toBeInTheDocument();
  });

  it("muestra los contactos y un guion cuando faltan", async () => {
    renderWithProviders(<CustomerList />);
    await screen.findByRole("table");

    expect(screen.getAllByText("lucia@fitium.app").length).toBeGreaterThan(0);
    expect(screen.getAllByText("3001234567").length).toBeGreaterThan(0);
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("muestra «Cargando clientes» mientras llega la primera respuesta", async () => {
    getCustomers.mockReturnValue(new Promise(() => {}));
    renderWithProviders(<CustomerList />);

    expect(await screen.findByText("Cargando clientes")).toBeInTheDocument();
  });

  it("muestra el vacío cuando no hay clientes, con una acción para crear el primero", async () => {
    getCustomers.mockResolvedValue([]);
    const { user } = renderWithProviders(<CustomerList />);

    expect(
      await screen.findByText("Todavía no hay clientes"),
    ).toBeInTheDocument();
    const createButtons = screen.getAllByRole("button", {
      name: "Nuevo cliente",
    });
    expect(createButtons).toHaveLength(2);

    await user.click(createButtons[1]);

    expect(
      await screen.findByRole("dialog", { name: "Nuevo cliente" }),
    ).toBeInTheDocument();
  });

  it("filters the list with the counts of each status", async () => {
    const { user } = renderWithProviders(<CustomerList />);
    await screen.findByRole("table");
    const statusFilter = within(getStatusFilter());
    expect(
      statusFilter.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Todos 3", "Activos 2", "Inactivos 1"]);
    expect(statusFilter.getByRole("button", { name: "Todos 3" })).toHaveAttribute("aria-pressed", "true");

    await user.click(statusFilter.getByRole("button", { name: "Inactivos 1" }));

    expect(visibleNames()).toEqual(["Carlos Ramírez"]);
    expect(statusFilter.getByRole("button", { name: "Inactivos 1" })).toHaveAttribute("aria-pressed", "true");
    expect(statusFilter.getByRole("button", { name: "Todos 3" })).toHaveAttribute("aria-pressed", "false");
  });

  it("sorts by name with a single button, without a menu", async () => {
    const { user } = renderWithProviders(<CustomerList />);
    await screen.findByRole("table");

    await user.click(screen.getByRole("button", { name: "A–Z, cambiar el orden" }));

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(visibleNames()).toEqual(["Lucía Fernández", "Carlos Ramírez", "Ana Torres"]);
  });

  it("offers the way back when the filter and the search leave nothing", async () => {
    const { user } = renderWithProviders(<CustomerList />);
    await screen.findByRole("table");
    await user.click(within(getStatusFilter()).getByRole("button", { name: "Inactivos 1" }));
    await user.type(screen.getByRole("textbox", { name: "Buscar clientes" }), "ana");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ver todos los clientes" }));

    expect(visibleNames()).toHaveLength(3);
    expect(screen.getByRole("textbox", { name: "Buscar clientes" })).toHaveValue("");
    expect(screen.getByRole("heading", { name: "Listado de clientes" })).toHaveFocus();
  });

  it("moves the focus to the list when the reload removes the deactivated row", async () => {
    getCustomerById.mockResolvedValue(lucia);
    changeStatusCustomer.mockResolvedValue({ ...lucia, status: false });
    const { user } = renderWithProviders(<CustomerList />);
    await screen.findByRole("table");
    await user.click(within(getStatusFilter()).getByRole("button", { name: "Activos 2" }));
    let finishReload = (_customers: typeof catalog) => {};
    getCustomers.mockReturnValue(new Promise((resolve) => { finishReload = resolve; }));

    const button = await chooseRowAction(user, "Lucía Fernández", "Desactivar");
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: /^desactivar$/i }));
    await waitFor(() => expect(button).toHaveFocus());
    await act(async () => finishReload([{ ...lucia, status: false }, ...catalog.slice(1)]));

    await waitFor(() => expect(button).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Listado de clientes" })).toHaveFocus();
  });

  it("shows one contact under the name: the phone, else the email", async () => {
    renderWithProviders(<CustomerList />);
    await screen.findByRole("table");
    const contactOf = (name: string) =>
      screen.getByRole("link", { name }).closest("td")?.querySelector("[data-slot=row-contact]")?.textContent;

    expect(contactOf("Lucía Fernández")).toBe("3001234567");
    expect(contactOf("Ana Torres")).toBe("ana@fitium.app");
  });

  it("keeps the other row actions in a menu", async () => {
    const { user } = renderWithProviders(<CustomerList />);

    const { menu } = await openRowMenu(user, "Lucía Fernández");
    expect(
      within(menu).getAllByRole("menuitem").map((option) => option.textContent),
    ).toEqual(["Ver historial", "Nueva venta", "Editar datos", "Desactivar"]);
    expect(within(menu).getByRole("menuitem", { name: "Ver historial" })).toHaveAttribute("href", "/clientes/cus-1");
    expect(within(menu).getByRole("menuitem", { name: "Nueva venta" })).toHaveAttribute("href", "/ventas/nueva?cliente=cus-1");
    await user.keyboard("{Escape}");

    const inactiveMenu = await openRowMenu(user, "Carlos Ramírez");
    expect(within(inactiveMenu.menu).queryByRole("menuitem", { name: "Nueva venta" })).not.toBeInTheDocument();
    expect(within(inactiveMenu.menu).getByRole("menuitem", { name: "Activar" })).toBeInTheDocument();
  });

  it("edits from the menu and returns the focus to its button", async () => {
    const { user } = renderWithProviders(<CustomerList />);

    const button = await chooseRowAction(user, "Lucía Fernández", "Editar datos");
    const dialog = await screen.findByRole("dialog", { name: "Editar cliente" });
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(button).toHaveFocus());
  });

  it("bloquea el cambio de estado mientras la lista se recarga", async () => {
    const { queryClient, user } = renderWithProviders(<CustomerList />);
    const { menu } = await openRowMenu(user, "Lucía Fernández");
    expect(within(menu).getByRole("menuitem", { name: "Desactivar" })).not.toHaveAttribute("aria-disabled");

    getCustomers.mockReturnValue(new Promise(() => {}));
    await act(async () => {
      void queryClient.invalidateQueries();
    });

    await waitFor(() =>
      expect(
        screen.getByRole("menuitem", { name: "Desactivar" }),
      ).toHaveAttribute("aria-disabled", "true"),
    );
  });
});

describe("CustomerList - crear", () => {
  beforeEach(() => {
    getCustomers.mockResolvedValue(catalog);
  });

  it("crea el cliente, avisa, cierra y recarga", async () => {
    createCustomer.mockResolvedValue({
      id: "cus-9",
      firstName: "Ana",
      lastName: "Gómez",
      email: "",
      phone: "",
      status: true,
    });
    const { user } = renderWithProviders(<CustomerList />);
    const dialog = await openCreateDialog(user);

    const firstName = within(dialog).getByLabelText("Nombre");
    expect(firstName).toHaveFocus();
    await user.type(firstName, "  Ana  ");
    await user.type(within(dialog).getByLabelText("Apellido"), "Gómez");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cliente" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(createCustomer).toHaveBeenCalledTimes(1);
    expect(createCustomer).toHaveBeenCalledWith({
      firstName: "Ana",
      lastName: "Gómez",
      email: "",
      phone: "",
    });
    expect(toast.success).toHaveBeenCalledWith("Cliente creado", {
      description: '"Ana Gómez" ya está en la lista de clientes.',
    });
    await waitFor(() => expect(getCustomers).toHaveBeenCalledTimes(2));
  });

  it("si el servidor rechaza, el error se ve una sola vez dentro del diálogo, que sigue abierto", async () => {
    createCustomer.mockRejectedValue(new Error("duplicado"));
    const { user } = renderWithProviders(<CustomerList />);
    const dialog = await openCreateDialog(user);

    await user.type(within(dialog).getByLabelText("Nombre"), "Ana");
    await user.type(within(dialog).getByLabelText("Apellido"), "Gómez");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cliente" }),
    );

    const alerts = await within(dialog).findAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent("No pudimos crear el cliente");
    expect(alerts[0]).toHaveTextContent("Revisa los datos e inténtalo de nuevo.");
    expect(dialog).toBeInTheDocument();
    expect(createCustomer).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["", "", "El nombre es obligatorio."],
    ["ab", "Gómez", "El nombre debe tener al menos 3 caracteres."],
  ])(
    "valida el nombre «%s» sin llamar al servidor",
    async (firstName, lastName, message) => {
      const { user } = renderWithProviders(<CustomerList />);
      const dialog = await openCreateDialog(user);

      if (firstName) {
        await user.type(within(dialog).getByLabelText("Nombre"), firstName);
      }
      if (lastName) {
        await user.type(within(dialog).getByLabelText("Apellido"), lastName);
      }
      await user.click(
        within(dialog).getByRole("button", { name: "Guardar cliente" }),
      );

      expect(await within(dialog).findByText(message)).toBeInTheDocument();
      expect(createCustomer).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["no-es-correo", "", "El correo no tiene un formato válido."],
    ["", "123", "El celular debe tener 10 dígitos y empezar por 3."],
  ])(
    "valida los datos de contacto «%s» / «%s» sin llamar al servidor",
    async (email, phone, message) => {
      const { user } = renderWithProviders(<CustomerList />);
      const dialog = await openCreateDialog(user);

      await user.type(within(dialog).getByLabelText("Nombre"), "Ana");
      await user.type(within(dialog).getByLabelText("Apellido"), "Gómez");
      if (email) {
        await user.type(
          within(dialog).getByLabelText("Correo (opcional)"),
          email,
        );
      }
      if (phone) {
        await user.type(
          within(dialog).getByLabelText("Celular (opcional)"),
          phone,
        );
      }
      await user.click(
        within(dialog).getByRole("button", { name: "Guardar cliente" }),
      );

      expect(await within(dialog).findByText(message)).toBeInTheDocument();
      expect(createCustomer).not.toHaveBeenCalled();
    },
  );

  it("cerrar sin cambios no pide confirmación y devuelve el foco al botón", async () => {
    const { user } = renderWithProviders(<CustomerList />);
    const dialog = await openCreateDialog(user);

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Nuevo cliente" }),
      ).toHaveFocus(),
    );
  });
});

describe("CustomerList - editar", () => {
  beforeEach(() => {
    getCustomers.mockResolvedValue(catalog);
  });

  it("carga los datos actuales, guarda el cambio, avisa y devuelve el foco a la fila", async () => {
    editCustomer.mockResolvedValue({ ...lucia, firstName: "Laura" });
    const { user } = renderWithProviders(<CustomerList />);
    const { button, dialog } = await openEditDialog(
      user,
      "Lucía Fernández",
    );

    const firstName = within(dialog).getByLabelText("Nombre");
    expect(firstName).toHaveValue("Lucía");
    expect(within(dialog).getByLabelText("Apellido")).toHaveValue("Fernández");
    expect(within(dialog).getByLabelText("Correo (opcional)")).toHaveValue(
      "lucia@fitium.app",
    );
    expect(within(dialog).getByLabelText("Celular (opcional)")).toHaveValue(
      "3001234567",
    );

    await user.clear(firstName);
    await user.type(firstName, "Laura");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCustomer).toHaveBeenCalledTimes(1);
    expect(editCustomer).toHaveBeenCalledWith("cus-1", {
      firstName: "Laura",
      lastName: "Fernández",
      email: "lucia@fitium.app",
      phone: "3001234567",
    });
    expect(toast.success).toHaveBeenCalledWith("Cliente actualizado", {
      description: 'Los datos de "Laura Fernández" se guardaron correctamente.',
    });
    await waitFor(() => expect(getCustomers).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(button).toHaveFocus());
  });

  it("no envía una edición sin cambios y solo avisa", async () => {
    const { user } = renderWithProviders(<CustomerList />);
    const { dialog } = await openEditDialog(user, "Lucía Fernández");

    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCustomer).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith("Sin cambios", {
      description: "El cliente conserva los mismos datos.",
    });
  });

  it("si el servidor rechaza, muestra el error en el diálogo", async () => {
    editCustomer.mockRejectedValue(new Error("duplicado"));
    const { user } = renderWithProviders(<CustomerList />);
    const { dialog } = await openEditDialog(user, "Lucía Fernández");

    const firstName = within(dialog).getByLabelText("Nombre");
    await user.clear(firstName);
    await user.type(firstName, "Laura");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    const alerts = await within(dialog).findAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent("No pudimos editar el cliente");
  });
});

describe("CustomerList - activar", () => {
  it("activa un cliente inactivo tras confirmar", async () => {
    getCustomers.mockResolvedValue(catalog);
    getCustomerById.mockResolvedValue(catalog[1]);
    changeStatusCustomer.mockResolvedValue({ ...catalog[1], status: true });
    const { user } = renderWithProviders(<CustomerList />);

    const button = await chooseRowAction(user, "Carlos Ramírez", "Activar");
    const dialog = await screen.findByRole("alertdialog", {
      name: "Activar cliente",
    });
    expect(dialog).toHaveTextContent(
      "¿Seguro que deseas activar el cliente «Carlos Ramírez»?",
    );
    await user.click(within(dialog).getByRole("button", { name: /^activar$/i }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(changeStatusCustomer).toHaveBeenCalledWith("cus-2", true);
    expect(toast.success).toHaveBeenCalledWith("Cliente activado", {
      description: "El cliente volvió a estar disponible en la lista de clientes.",
    });
    await waitFor(() => expect(button).toHaveFocus());
  });
});

describe("CustomerList - desactivar", () => {
  async function confirmDeactivation(user: User) {
    await chooseRowAction(user, "Lucía Fernández", "Desactivar");
    const dialog = await screen.findByRole("alertdialog", {
      name: "Desactivar cliente",
    });
    await user.click(
      within(dialog).getByRole("button", { name: /^desactivar$/i }),
    );
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  }

  beforeEach(() => {
    getCustomers.mockResolvedValue(catalog);
  });

  it("explica que el cliente sigue en la lista como inactivo", async () => {
    const { user } = renderWithProviders(<CustomerList />);

    await chooseRowAction(user, "Lucía Fernández", "Desactivar");

    expect(
      await screen.findByRole("alertdialog", { name: "Desactivar cliente" }),
    ).toHaveTextContent(
      "Quedará marcado como inactivo. Su historial se conserva.",
    );
  });

  it("envía el estado deseado (inactivo) tras confirmar", async () => {
    getCustomerById.mockResolvedValue(lucia);
    changeStatusCustomer.mockResolvedValue({ ...lucia, status: false });
    const { user } = renderWithProviders(<CustomerList />);

    await confirmDeactivation(user);

    expect(changeStatusCustomer).toHaveBeenCalledWith("cus-1", false);
    expect(toast.success).toHaveBeenCalledWith("Cliente desactivado", {
      description: "El cliente quedó marcado como inactivo.",
    });
  });

  it("no envía nada si en el servidor ya estaba inactivo", async () => {
    getCustomerById.mockResolvedValue({ ...lucia, status: false });
    const { user } = renderWithProviders(<CustomerList />);

    await confirmDeactivation(user);

    expect(changeStatusCustomer).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalled();
  });

  it("si el cliente ya no existe, avisa y no envía nada", async () => {
    const config = { headers: new AxiosHeaders() };
    getCustomerById.mockRejectedValue(
      new AxiosError("Not found", "ERR_BAD_REQUEST", config, null, {
        status: 404,
        statusText: "",
        headers: {},
        config,
        data: {},
      }),
    );
    const { user } = renderWithProviders(<CustomerList />);

    await confirmDeactivation(user);

    expect(changeStatusCustomer).not.toHaveBeenCalled();
    expect(toast.warning).toHaveBeenCalled();
  });
});

describe("CustomerList - búsqueda", () => {
  beforeEach(() => {
    getCustomers.mockResolvedValue(catalog);
  });

  it("busca por nombre, apellido y celular sin separadores", async () => {
    const { user } = renderWithProviders(<CustomerList />);
    await screen.findByRole("table");
    const search = screen.getByRole("textbox", { name: "Buscar clientes" });

    await user.type(search, "ram");
    expect(visibleNames()).toEqual(["Carlos Ramírez"]);

    await user.clear(search);
    await user.type(search, "3001234567");
    expect(visibleNames()).toEqual(["Lucía Fernández"]);
  });
});
