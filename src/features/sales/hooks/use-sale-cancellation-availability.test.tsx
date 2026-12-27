import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { useSaleCancellationAvailability } from "./use-sale-cancellation-availability";

const { getOpenCashRegister } = vi.hoisted(() => ({
  getOpenCashRegister: vi.fn(),
}));

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/cash-register/api/cash-register.api")
  >()),
  getOpenCashRegister,
}));

function renderAvailability(sale: {
  status: "PAID" | "PENDING" | "CANCELLED";
  cashRegisterId: string;
}) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return renderHook(() => useSaleCancellationAvailability(sale), { wrapper });
}

const openRegister = {
  id: "cash-1",
  registerNumber: 12,
  initialAmount: 100_000,
  openedAt: "2026-12-01T13:00:00.000Z",
};

describe("useSaleCancellationAvailability", () => {
  beforeEach(() => {
    getOpenCashRegister.mockReset();
  });

  it("checks the open register and allows cancelling a sale of that register", async () => {
    getOpenCashRegister.mockResolvedValue(openRegister);

    const { result } = renderAvailability({
      status: "PAID",
      cashRegisterId: "cash-1",
    });

    expect(result.current.availability).toBe("checking");
    await waitFor(() => expect(result.current.availability).toBe("allowed"));
    expect(getOpenCashRegister).toHaveBeenCalledTimes(1);
  });

  it("says the register is closed when the sale belongs to an older register", async () => {
    getOpenCashRegister.mockResolvedValue({ ...openRegister, id: "cash-2" });

    const { result } = renderAvailability({
      status: "PAID",
      cashRegisterId: "cash-1",
    });

    await waitFor(() =>
      expect(result.current.availability).toBe("register-closed"),
    );
  });

  it("does not ask for the register when the sale is already cancelled", () => {
    const { result } = renderAvailability({
      status: "CANCELLED",
      cashRegisterId: "cash-1",
    });

    expect(result.current.availability).toBe("already-cancelled");
    expect(getOpenCashRegister).not.toHaveBeenCalled();
  });

  it("reports a failed check and can check again", async () => {
    getOpenCashRegister.mockRejectedValueOnce(new Error("offline"));
    getOpenCashRegister.mockResolvedValueOnce(openRegister);

    const { result } = renderAvailability({
      status: "PAID",
      cashRegisterId: "cash-1",
    });

    await waitFor(() =>
      expect(result.current.availability).toBe("check-failed"),
    );

    await result.current.checkAgain();

    await waitFor(() => expect(result.current.availability).toBe("allowed"));
  });
});
