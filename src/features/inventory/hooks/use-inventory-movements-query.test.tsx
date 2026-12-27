import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  InventoryMovementFilters,
  InventoryMovementSummary,
} from "@/features/inventory/types/inventory.type";
import { queryKeys } from "@/shared/api/query-keys";
import { createTestQueryClient } from "@/shared/test/render";

import { useInventoryMovementsQuery } from "./use-inventory-movements-query";

const { getInventoryMovements } = vi.hoisted(() => ({
  getInventoryMovements: vi.fn(),
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  getInventoryMovements,
}));

const movement: InventoryMovementSummary = {
  id: "mov-1",
  productId: "prod-1",
  quantity: 5,
  type: "IN",
  createdAt: "2026-03-12T10:00:00.000Z",
};

function renderMovementsQuery(filters: InventoryMovementFilters) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const rendered = renderHook(
    (props: { filters: InventoryMovementFilters }) =>
      useInventoryMovementsQuery(props.filters),
    { wrapper, initialProps: { filters } },
  );
  return { ...rendered, queryClient };
}

describe("useInventoryMovementsQuery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches the movements with the filters under the filtered query key", async () => {
    getInventoryMovements.mockResolvedValue([movement]);
    const { result, queryClient } = renderMovementsQuery({ productId: "prod-1" });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getInventoryMovements).toHaveBeenCalledWith({ productId: "prod-1" });
    expect(result.current.data).toEqual([movement]);
    expect(
      queryClient.getQueryData(queryKeys.inventory.movements({ productId: "prod-1" })),
    ).toEqual([movement]);
  });

  it("keeps the previous movements while new filters load", async () => {
    getInventoryMovements.mockResolvedValueOnce([movement]);
    const { result, rerender } = renderMovementsQuery({});
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    getInventoryMovements.mockImplementation(() => new Promise(() => {}));
    rerender({ filters: { productId: "prod-1" } });

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(true));
    expect(result.current.data).toEqual([movement]);
  });

  it("does not retry a failed request", async () => {
    getInventoryMovements.mockRejectedValue(new Error("sin red"));
    const { result } = renderMovementsQuery({});

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getInventoryMovements).toHaveBeenCalledTimes(1);
  });
});
