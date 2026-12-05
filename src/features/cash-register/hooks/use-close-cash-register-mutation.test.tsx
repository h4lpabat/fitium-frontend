import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { useCloseCashRegisterMutation } from "./use-close-cash-register-mutation";

const { closeCashRegister } = vi.hoisted(() => ({
  closeCashRegister: vi.fn(),
}));

vi.mock("@/features/cash-register/api/cash-register.api", () => ({
  closeCashRegister,
  getCashRegisterErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

function renderCloseMutation() {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(["cash-registers", "open"], { id: "7" });
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onCloseAttemptFinished = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () =>
      useCloseCashRegisterMutation({
        cashRegisterId: "7",
        onCloseAttemptFinished,
      }),
    { wrapper },
  );
  return { result, queryClient, invalidateQueries, onCloseAttemptFinished };
}

describe("useCloseCashRegisterMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("closes the register, toasts, clears the open register and refreshes the list", async () => {
    closeCashRegister.mockResolvedValue({ id: "7" });
    const { result, queryClient, invalidateQueries, onCloseAttemptFinished } =
      renderCloseMutation();

    act(() => result.current.mutate(150_000));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(closeCashRegister).toHaveBeenCalledWith("7", 150_000);
    expect(toast.success).toHaveBeenCalledWith("Caja cerrada", {
      description: expect.stringMatching(
        /El turno se cerró con \$\s?150\.000 en efectivo\./,
      ),
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cash-registers"],
    });
    expect(queryClient.getQueryData(["cash-registers", "open"])).toBeNull();
    expect(onCloseAttemptFinished).toHaveBeenCalledTimes(1);
  });

  it("keeps the error inline and refreshes the detail so a closed register shows up", async () => {
    closeCashRegister.mockRejectedValue(new Error("conflict"));
    const { result, queryClient, invalidateQueries, onCloseAttemptFinished } =
      renderCloseMutation();

    act(() => result.current.mutate(150_000));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "No se pudo cerrar la caja. Inténtalo de nuevo.",
      ),
    );
    expect(toast.error).not.toHaveBeenCalled();
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["cash-registers", "detail", "7"],
    });
    expect(queryClient.getQueryData(["cash-registers", "open"])).toEqual({
      id: "7",
    });
    expect(onCloseAttemptFinished).toHaveBeenCalledTimes(1);
  });
});
