import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Customer } from "@/features/customers/types/customer";
import { createTestQueryClient } from "@/shared/test/render";

import { useSaveCustomerMutation } from "./use-save-customer-mutation";

const { createCustomer, editCustomer } = vi.hoisted(() => ({
  createCustomer: vi.fn(),
  editCustomer: vi.fn(),
}));

vi.mock("@/features/customers/api/customer.api", () => ({
  createCustomer,
  editCustomer,
  getCustomerErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const existingCustomer: Customer = {
  id: "cus-1",
  firstName: "Lucía",
  lastName: "Fernández",
  email: "lucia@fitium.app",
  phone: "3001234567",
  status: true,
};

const formValues = {
  firstName: "Lucía",
  lastName: "Gómez",
  email: "lucia@fitium.app",
  phone: "3001234567",
};

function renderSaveMutation(
  mode: "create" | "edit",
  customer: Customer | null = null,
) {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onSaved = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useSaveCustomerMutation({ mode, customer, onSaved }),
    { wrapper },
  );
  return { result, onSaved, invalidateQueries };
}

describe("useSaveCustomerMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates the customer with every field, shows the success toast, refreshes and notifies", async () => {
    createCustomer.mockResolvedValue({ ...existingCustomer, ...formValues });
    const { result, onSaved, invalidateQueries } = renderSaveMutation("create");

    act(() => result.current.mutate(formValues));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onSaved).toHaveBeenCalledWith({ ...existingCustomer, ...formValues });
    expect(createCustomer).toHaveBeenCalledWith(formValues);
    expect(editCustomer).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Cliente creado", {
      description: '"Lucía Gómez" ya está en la lista de clientes.',
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["customers"] });
  });

  it("edits the given customer with the new data", async () => {
    editCustomer.mockResolvedValue({ ...existingCustomer, ...formValues });
    const { result, onSaved } = renderSaveMutation("edit", existingCustomer);

    act(() => result.current.mutate(formValues));

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(editCustomer).toHaveBeenCalledWith("cus-1", formValues);
    expect(createCustomer).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Cliente actualizado", {
      description:
        'Los datos de "Lucía Gómez" se guardaron correctamente.',
    });
  });

  it("keeps the create error inline without a toast and does not notify", async () => {
    createCustomer.mockRejectedValue(new Error("conflict"));
    const { result, onSaved } = renderSaveMutation("create");

    act(() => result.current.mutate(formValues));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "Revisa los datos e inténtalo de nuevo.",
      ),
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("fails without calling the server when editing with no customer", async () => {
    const { result, onSaved } = renderSaveMutation("edit", null);

    act(() => result.current.mutate(formValues));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "Revisa los datos e inténtalo de nuevo.",
      ),
    );
    expect(editCustomer).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
