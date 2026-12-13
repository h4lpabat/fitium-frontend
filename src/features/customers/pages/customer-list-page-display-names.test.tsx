import { screen, waitFor, within } from "@testing-library/react";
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
  getCustomerErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

const uppercaseCustomer = {
  id: "cus-1",
  firstName: "JUAN",
  lastName: "DE LA PEÑA",
  email: "juan@fitium.app",
  phone: "3001234567",
  status: true,
};

const mixedCaseCustomer = {
  id: "cus-2",
  firstName: "Ronald",
  lastName: "McDonald",
  email: null,
  phone: "3109876543",
  status: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  getCustomers.mockResolvedValue([uppercaseCustomer, mixedCaseCustomer]);
});

describe("CustomerList - display names", () => {
  it("shows single case names formatted and mixed case names as written", async () => {
    renderWithProviders(<CustomerList />);

    expect(
      await screen.findByRole("link", { name: "Juan de la Peña" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ronald McDonald" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("JUAN DE LA PEÑA")).not.toBeInTheDocument();
  });

  it("names the row actions with the display name", async () => {
    renderWithProviders(<CustomerList />);

    expect(
      await screen.findByRole("button", { name: "Editar Juan de la Peña" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Desactivar Juan de la Peña" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver historial de Juan de la Peña" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Activar Ronald McDonald" }),
    ).toBeInTheDocument();
  });

  it("quotes the display name in the status dialog", async () => {
    const { user } = renderWithProviders(<CustomerList />);

    await user.click(
      await screen.findByRole("button", { name: "Desactivar Juan de la Peña" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "Desactivar cliente",
    });

    expect(dialog).toHaveTextContent(
      "¿Seguro que deseas desactivar el cliente «Juan de la Peña»?",
    );
  });

  it("still finds an uppercase customer when searching in lowercase", async () => {
    const { user } = renderWithProviders(<CustomerList />);
    await screen.findByRole("table");

    await user.type(
      screen.getByRole("textbox", { name: "Buscar clientes" }),
      "juan",
    );

    expect(
      screen.getByRole("link", { name: "Juan de la Peña" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Ronald McDonald" }),
    ).not.toBeInTheDocument();
  });
});

describe("CustomerList - display names when saving", () => {
  it("edits the raw stored name and sends what was typed", async () => {
    editCustomer.mockResolvedValue({ ...uppercaseCustomer, lastName: "DE LA PEÑA GIL" });
    const { user } = renderWithProviders(<CustomerList />);

    await user.click(
      await screen.findByRole("button", { name: "Editar Juan de la Peña" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Editar cliente" });
    expect(within(dialog).getByLabelText("Nombre")).toHaveValue("JUAN");
    const lastName = within(dialog).getByLabelText("Apellido");
    expect(lastName).toHaveValue("DE LA PEÑA");

    await user.type(lastName, " GIL");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCustomer).toHaveBeenCalledWith("cus-1", {
      firstName: "JUAN",
      lastName: "DE LA PEÑA GIL",
      email: "juan@fitium.app",
      phone: "3001234567",
    });
    expect(toast.success).toHaveBeenCalledWith("Cliente actualizado", {
      description:
        'Los datos de "Juan de la Peña Gil" se guardaron correctamente.',
    });
  });

  it("creates with the typed name and shows the display name in the toast", async () => {
    createCustomer.mockResolvedValue({
      id: "cus-9",
      firstName: "ANA",
      lastName: "GÓMEZ",
      email: "",
      phone: "",
      status: true,
    });
    const { user } = renderWithProviders(<CustomerList />);

    await user.click(
      await screen.findByRole("button", { name: "Nuevo cliente" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Nuevo cliente" });
    await user.type(within(dialog).getByLabelText("Nombre"), "ANA");
    await user.type(within(dialog).getByLabelText("Apellido"), "GÓMEZ");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cliente" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(createCustomer).toHaveBeenCalledWith({
      firstName: "ANA",
      lastName: "GÓMEZ",
      email: "",
      phone: "",
    });
    expect(toast.success).toHaveBeenCalledWith("Cliente creado", {
      description: '"Ana Gómez" ya está en la lista de clientes.',
    });
  });
});
