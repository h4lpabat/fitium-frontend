import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCustomerById } from "@/features/customers/api/customer.api";
import { useCustomerByIdQuery } from "@/features/customers/hooks/use-customer-by-id-query";

vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomerById: vi.fn(),
}));

function renderQueryHook<THookResult>(hook: () => THookResult) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retryDelay: 0 } },
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { ...renderHook(hook, { wrapper }), queryClient };
}

const customer = {
  id: "cus-1",
  firstName: "Lucía",
  lastName: "Fernández",
  email: null,
  phone: null,
  status: true,
};

describe("useCustomerByIdQuery", () => {
  beforeEach(() => {
    vi.mocked(getCustomerById).mockReset();
  });

  it("caches the plain customer under its own key, never the history key", async () => {
    vi.mocked(getCustomerById).mockResolvedValue(customer);

    const { result, queryClient } = renderQueryHook(() =>
      useCustomerByIdQuery("cus-1"),
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getCustomerById).toHaveBeenCalledWith("cus-1");
    expect(queryClient.getQueryData(["customers", "by-id", "cus-1"])).toEqual(
      customer,
    );
    expect(
      queryClient.getQueryData(["customers", "detail", "cus-1"]),
    ).toBeUndefined();
  });

  it("does not fetch without a customer id (sale without customer)", () => {
    const { result } = renderQueryHook(() => useCustomerByIdQuery(null));

    expect(result.current.fetchStatus).toBe("idle");
    expect(getCustomerById).not.toHaveBeenCalled();
  });

  it("does not retry automatically when it fails", async () => {
    vi.mocked(getCustomerById).mockRejectedValue(new Error("boom"));

    const { result } = renderQueryHook(() => useCustomerByIdQuery("cus-1"));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getCustomerById).toHaveBeenCalledTimes(1);
  });
});
