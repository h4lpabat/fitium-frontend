import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCustomers } from "@/features/customers/api/customer.api";
import { useCustomersQuery } from "@/features/customers/hooks/use-customers-query";

vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomers: vi.fn(),
}));

function renderQueryHook<T>(hook: () => T) {
  // Cliente con los reintentos por defecto (3, con espera): el hook debe
  // desactivarlos él mismo, como hacen hoy las páginas.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retryDelay: 0 } },
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { ...renderHook(hook, { wrapper }), queryClient };
}

const hook = useCustomersQuery;
const fetcher = getCustomers;
const key = ["customers"];

describe("useCustomersQuery", () => {
  beforeEach(() => {
    vi.mocked(fetcher).mockReset();
  });

  it("guarda los datos bajo la clave de clientes", async () => {
    const data = [{ id: "1" }];
    vi.mocked(fetcher).mockResolvedValue(data as never);

    const { result, queryClient } = renderQueryHook(() => hook());

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(data);
    expect(queryClient.getQueryData([...key])).toEqual(data);
  });

  it("no reintenta automáticamente cuando falla", async () => {
    vi.mocked(fetcher).mockRejectedValue(new Error("boom"));

    const { result } = renderQueryHook(() => hook());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
