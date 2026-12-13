import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { useCustomerListPage } from "./use-customer-list-page";

const { getCustomers } = vi.hoisted(() => ({ getCustomers: vi.fn() }));

vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomers,
  getCustomerErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const lucia = {
  id: "cus-1",
  firstName: "Lucía",
  lastName: "Fernández",
  email: "lucia@fitium.app",
  phone: "3001234567",
  status: true,
};
const carlos = {
  id: "cus-2",
  firstName: "Carlos",
  lastName: "Ramírez",
  email: null,
  phone: null,
  status: false,
};

function renderListPage() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCustomerListPage(), { wrapper });
}

describe("useCustomerListPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCustomers.mockResolvedValue([lucia, carlos]);
  });

  it("loads the customers and starts with every dialog closed", async () => {
    const { result } = renderListPage();

    await waitFor(() =>
      expect(result.current.customerQuery.data).toEqual([lucia, carlos]),
    );
    expect(result.current.openDialog).toBeNull();
    expect(result.current.selectedCustomer).toBeNull();
    expect(result.current.statusItem).toBeNull();
  });

  it("opens the create dialog", () => {
    const { result } = renderListPage();

    act(() => result.current.openCreateDialog());

    expect(result.current.openDialog).toBe("create");
  });

  it("opens the edit dialog for a row and remembers its trigger", () => {
    const { result } = renderListPage();
    const editButton = document.createElement("button");

    act(() => result.current.tableMeta.onEdit(lucia, editButton));

    expect(result.current.openDialog).toBe("edit");
    expect(result.current.selectedCustomer).toEqual(lucia);
    expect(result.current.getRowTrigger()).toBe(editButton);
  });

  it("opens the status dialog with the full name mapped to a toggle item", () => {
    const { result } = renderListPage();
    const statusButton = document.createElement("button");

    act(() => result.current.tableMeta.onToggleStatus(carlos, statusButton));

    expect(result.current.openDialog).toBe("status");
    expect(result.current.statusItem).toEqual({
      id: "cus-2",
      name: "«Carlos Ramírez»",
      active: false,
    });
    expect(result.current.getRowTrigger()).toBe(statusButton);
  });

  it("closes a dialog but keeps the selected customer for the exit animation", () => {
    const { result } = renderListPage();

    act(() =>
      result.current.tableMeta.onEdit(lucia, document.createElement("button")),
    );
    act(() => result.current.getDialogOpenChangeHandler("edit")(false));

    expect(result.current.openDialog).toBeNull();
    expect(result.current.selectedCustomer).toEqual(lucia);
  });

  it("keeps the table actions stable across renders", () => {
    const { result, rerender } = renderListPage();
    const firstTableMeta = result.current.tableMeta;

    rerender();

    expect(result.current.tableMeta).toBe(firstTableMeta);
  });

  it("explains load errors with the connection fallback", () => {
    const { result } = renderListPage();

    expect(result.current.getLoadErrorMessage(new Error("offline"))).toBe(
      "Revisa tu conexión e inténtalo de nuevo.",
    );
  });
});
