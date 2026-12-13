import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { CustomerDetail } from "./customer-detail-page";

const { getCustomerHistory, editCustomer, createCustomer, toast } = vi.hoisted(
  () => ({
    getCustomerHistory: vi.fn(),
    editCustomer: vi.fn(),
    createCustomer: vi.fn(),
    toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
  }),
);

vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomerHistory,
  editCustomer,
  createCustomer,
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

const history = {
  customer: uppercaseCustomer,
  pendingBalance: 0,
  currentMembership: {
    id: "mem-1",
    planName: "PLAN VIP MENSUAL",
    startDate: "2026-11-01T00:00:00.000Z",
    endDate: "2026-12-01T00:00:00.000Z",
    status: "ACTIVE" as const,
  },
  sales: [],
};

function renderDetail() {
  return renderWithProviders(<CustomerDetail />, {
    route: "/clientes/cus-1",
    path: "/clientes/:id",
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  getCustomerHistory.mockResolvedValue(history);
});

describe("CustomerDetail - display names", () => {
  it("shows the display name in the page title and the profile header", async () => {
    renderDetail();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Historial de Juan de la Peña",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Juan de la Peña")).toBeInTheDocument();
    expect(screen.queryByText(/JUAN DE LA PEÑA/)).not.toBeInTheDocument();
    expect(screen.getByText("Plan VIP mensual")).toBeInTheDocument();
  });

  it("keeps a mixed case name as written", async () => {
    getCustomerHistory.mockResolvedValue({
      ...history,
      customer: { ...uppercaseCustomer, firstName: "Ronald", lastName: "McDonald" },
    });
    renderDetail();

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Historial de Ronald McDonald",
      }),
    ).toBeInTheDocument();
  });

  it("edits the raw stored name, sends it unchanged and names the display name in the toast", async () => {
    editCustomer.mockResolvedValue({ ...uppercaseCustomer, phone: "3007654321" });
    const { user } = renderDetail();

    await user.click(
      await screen.findByRole("button", { name: "Editar datos" }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Editar cliente" });
    expect(within(dialog).getByLabelText("Nombre")).toHaveValue("JUAN");
    expect(within(dialog).getByLabelText("Apellido")).toHaveValue("DE LA PEÑA");

    const phone = within(dialog).getByLabelText("Celular (opcional)");
    await user.clear(phone);
    await user.type(phone, "3007654321");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editCustomer).toHaveBeenCalledWith("cus-1", {
      firstName: "JUAN",
      lastName: "DE LA PEÑA",
      email: "juan@fitium.app",
      phone: "3007654321",
    });
    expect(toast.success).toHaveBeenCalledWith("Cliente actualizado", {
      description: 'Los datos de "Juan de la Peña" se guardaron correctamente.',
    });
  });
});
