import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCustomerHistory } from "@/features/customers/api/customer.api";
import { useCustomerHistoryQuery } from "@/features/customers/hooks/use-customer-history-query";

vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomerHistory: vi.fn(),
}));

function renderQueryHook<T>(hook: () => T) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retryDelay: 0 } },
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { ...renderHook(hook, { wrapper }), queryClient };
}

const fetcher = getCustomerHistory;

const history = {
  customer: {
    id: "cus-1",
    firstName: "Lucía",
    lastName: "Fernández",
    email: null,
    phone: null,
    status: true,
  },
  pendingBalance: 0,
  currentMembership: null,
  sales: [],
};

describe("useCustomerHistoryQuery", () => {
  beforeEach(() => {
    vi.mocked(fetcher).mockReset();
  });

  it("guarda el historial bajo la clave del cliente", async () => {
    vi.mocked(fetcher).mockResolvedValue(history);

    const { result, queryClient } = renderQueryHook(() =>
      useCustomerHistoryQuery("cus-1"),
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetcher).toHaveBeenCalledWith("cus-1");
    expect(queryClient.getQueryData(["customers", "detail", "cus-1"])).toEqual(
      history,
    );
  });

  it("no consulta si todavía no hay id", () => {
    const { result } = renderQueryHook(() => useCustomerHistoryQuery(undefined));

    expect(result.current.fetchStatus).toBe("idle");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("no reintenta automáticamente cuando falla", async () => {
    vi.mocked(fetcher).mockRejectedValue(new Error("boom"));

    const { result } = renderQueryHook(() =>
      useCustomerHistoryQuery("cus-1"),
    );

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
