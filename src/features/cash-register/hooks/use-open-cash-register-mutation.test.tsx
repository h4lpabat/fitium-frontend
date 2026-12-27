import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CashRegister } from "@/features/cash-register/types/cash-register.type";
import { createTestQueryClient } from "@/shared/test/render";

import { useOpenCashRegisterMutation } from "./use-open-cash-register-mutation";

const { openCashRegister } = vi.hoisted(() => ({
  openCashRegister: vi.fn(),
}));

vi.mock("@/features/cash-register/api/cash-register.api", () => ({
  openCashRegister,
  getCashRegisterErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const openedRegister: CashRegister = {
  id: "caja-1",
  registerNumber: 12,
  initialAmount: 50_000,
  openedAt: "2026-11-21T15:30:00Z",
};

function renderOpenMutation() {
  const queryClient = createTestQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onOpened = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useOpenCashRegisterMutation({ onOpened }),
    { wrapper },
  );
  return { result, onOpened, queryClient, invalidateQueries };
}

describe("useOpenCashRegisterMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens the register, caches it as the open register, refreshes and notifies", async () => {
    openCashRegister.mockResolvedValue(openedRegister);
    const { result, onOpened, queryClient, invalidateQueries } =
      renderOpenMutation();

    act(() => result.current.mutate(50_000));

    await waitFor(() => expect(onOpened).toHaveBeenCalledTimes(1));
    expect(openCashRegister.mock.calls[0][0]).toBe(50_000);
    expect(onOpened).toHaveBeenCalledWith(openedRegister);
    expect(queryClient.getQueryData(["cash-registers", "open"])).toBe(
      openedRegister,
    );
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cash-registers"],
    });
    expect(toast.success).toHaveBeenCalledWith("Caja abierta", {
      description: "El turno se inició correctamente.",
    });
  });

  it("keeps the error inline without a toast and does not notify", async () => {
    openCashRegister.mockRejectedValue(new Error("conflict"));
    const { result, onOpened } = renderOpenMutation();

    act(() => result.current.mutate(50_000));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "No se pudo abrir la caja. Inténtalo de nuevo.",
      ),
    );
    expect(onOpened).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
