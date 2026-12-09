import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getSaleById } from "../api/sale.api";
import { parseSaleDetailResponse } from "../api/sale-response";
import { buildSaleDetailPayload } from "../test/sale-detail-fixtures";
import { useSaleDetailQuery } from "./use-sale-detail-query";

vi.mock("../api/sale.api", () => ({
  getSaleById: vi.fn(),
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

const sale = parseSaleDetailResponse(buildSaleDetailPayload());

describe("useSaleDetailQuery", () => {
  beforeEach(() => {
    vi.mocked(getSaleById).mockReset();
  });

  it("caches the sale under sales/detail/:id and passes the abort signal", async () => {
    vi.mocked(getSaleById).mockResolvedValue(sale);

    const { result, queryClient } = renderQueryHook(() =>
      useSaleDetailQuery("sale-1"),
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getSaleById).toHaveBeenCalledWith("sale-1", expect.any(AbortSignal));
    expect(queryClient.getQueryData(["sales", "detail", "sale-1"])).toEqual(
      sale,
    );
  });

  it("does not fetch without an id", () => {
    const { result } = renderQueryHook(() => useSaleDetailQuery(undefined));

    expect(result.current.fetchStatus).toBe("idle");
    expect(getSaleById).not.toHaveBeenCalled();
  });

  it("does not retry automatically when it fails", async () => {
    vi.mocked(getSaleById).mockRejectedValue(new Error("boom"));

    const { result } = renderQueryHook(() => useSaleDetailQuery("sale-1"));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getSaleById).toHaveBeenCalledTimes(1);
  });
});
