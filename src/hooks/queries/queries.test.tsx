import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getOpenCashRegister } from "@/features/cash-register/api/cash-register.api";
import { getCategories } from "@/features/categories/api/category.api";
import { getMembershipPlans } from "@/features/membership-plans/api/membership-plan.api";
import { getProducts } from "@/features/products/api/product.api";

import { useCategoriesQuery } from "@/features/categories/hooks/use-categories-query";
import { useOpenCashRegisterQuery } from "@/features/cash-register/hooks/use-open-cash-register-query";
import { usePlansQuery } from "@/features/membership-plans/hooks/use-plans-query";
import { useProductsQuery } from "@/features/products/hooks/use-products-query";

vi.mock("@/features/categories/api/category.api", () => ({ getCategories: vi.fn() }));
vi.mock("@/features/products/api/product.api", () => ({ getProducts: vi.fn() }));
vi.mock("@/features/cash-register/api/cash-register.api", () => ({ getOpenCashRegister: vi.fn() }));
vi.mock("@/features/membership-plans/api/membership-plan.api", () => ({ getMembershipPlans: vi.fn() }));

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

const cases = [
  {
    name: "useCategoriesQuery",
    hook: useCategoriesQuery,
    fetcher: getCategories,
    key: ["categories"],
  },
  {
    name: "useProductsQuery",
    hook: useProductsQuery,
    fetcher: getProducts,
    key: ["products"],
  },
  {
    name: "usePlansQuery",
    hook: usePlansQuery,
    fetcher: getMembershipPlans,
    key: ["plans"],
  },
  {
    name: "useOpenCashRegisterQuery",
    hook: useOpenCashRegisterQuery,
    fetcher: getOpenCashRegister,
    key: ["cash-registers", "open"],
  },
] as const;

describe.each(cases)("$name", ({ hook, fetcher, key }) => {
  beforeEach(() => {
    vi.mocked(fetcher).mockReset();
  });

  it("guarda los datos bajo la misma clave que usan hoy las páginas", async () => {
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
