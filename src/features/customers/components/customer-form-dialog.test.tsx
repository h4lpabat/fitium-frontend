import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Customer } from "@/features/customers/types/customer";
import { renderWithProviders } from "@/shared/test/render";

import { CustomerFormDialog } from "./customer-form-dialog";

const { createCustomer } = vi.hoisted(() => ({ createCustomer: vi.fn() }));

vi.mock("@/features/customers/api/customer.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/customers/api/customer.api")
  >()),
  createCustomer,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

const createdCustomer: Customer = {
  id: "c7a1c2a4-5b6d-4e8f-9a0b-1c2d3e4f5a6b",
  firstName: "Lucía",
  lastName: "Gómez",
  email: null,
  phone: null,
  status: true,
};

describe("CustomerFormDialog", () => {
  it("hands the saved customer to onSaved and never submits a surrounding form", async () => {
    createCustomer.mockResolvedValue(createdCustomer);
    const handleOuterSubmit = vi.fn((submitEvent: React.FormEvent) =>
      submitEvent.preventDefault(),
    );
    const handleSaved = vi.fn();
    const handleOpenChange = vi.fn();

    const { user } = renderWithProviders(
      <form onSubmit={handleOuterSubmit}>
        <CustomerFormDialog
          mode="create"
          open
          onOpenChange={handleOpenChange}
          onSaved={handleSaved}
        />
      </form>,
    );

    await user.type(screen.getByLabelText("Nombre"), "Lucía");
    await user.type(screen.getByLabelText("Apellido"), "Gómez");
    await user.click(screen.getByRole("button", { name: "Guardar cliente" }));

    await waitFor(() => expect(handleSaved).toHaveBeenCalledWith(createdCustomer));
    expect(handleOpenChange).toHaveBeenCalledWith(false);
    expect(handleOuterSubmit).not.toHaveBeenCalled();
  });
});
