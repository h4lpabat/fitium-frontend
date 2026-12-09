import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { useSalesListQuery } from "./use-sales-list-query";

const { getAllSales } = vi.hoisted(() => ({ getAllSales: vi.fn() }));

vi.mock("@/features/sales/api/sale.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/features/sales/api/sale.api")>();

  return { ...original, getAllSales };
});

function renderSalesListQuery(initialDay: string) {
  const queryClient = createTestQueryClient();

  return renderHook(
    ({ day }: { day: string }) =>
      useSalesListQuery({ startDate: day, endDate: day }),
    {
      initialProps: { day: initialDay },
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      ),
    },
  );
}

beforeEach(() => {
  getAllSales.mockReset();
});

describe("useSalesListQuery", () => {
  it("passes the query abort signal, so changing day stops the old page walk", async () => {
    getAllSales.mockReturnValueOnce(new Promise(() => {}));
    getAllSales.mockResolvedValueOnce([]);

    const { rerender } = renderSalesListQuery("2026-12-07");

    await waitFor(() => expect(getAllSales).toHaveBeenCalledTimes(1));
    expect(getAllSales.mock.calls[0][0]).toEqual({
      startDate: "2026-12-07",
      endDate: "2026-12-07",
    });
    const firstSignal = getAllSales.mock.calls[0][1] as AbortSignal;
    expect(firstSignal).toBeInstanceOf(AbortSignal);

    rerender({ day: "2026-12-06" });

    await waitFor(() => expect(getAllSales).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(firstSignal.aborted).toBe(true));
  });
});
