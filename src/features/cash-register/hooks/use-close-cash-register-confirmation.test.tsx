import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { useCloseCashRegisterConfirmation } from "./use-close-cash-register-confirmation";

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

function renderConfirmation() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCloseCashRegisterConfirmation("7"), { wrapper });
}

describe("useCloseCashRegisterConfirmation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("asks for confirmation before closing and keeps the pending amount", () => {
    const { result } = renderConfirmation();

    act(() => result.current.requestClose(150_000));

    expect(result.current.isConfirmOpen).toBe(true);
    expect(result.current.pendingCountedAmount).toBe(150_000);
    expect(closeCashRegister).not.toHaveBeenCalled();
  });

  it("closes the register on confirm and closes the dialog when it finishes", async () => {
    closeCashRegister.mockResolvedValue({ id: "7" });
    const { result } = renderConfirmation();

    act(() => result.current.requestClose(150_000));
    act(() => result.current.confirmClose());

    await waitFor(() => expect(result.current.closeMutation.isSuccess).toBe(true));
    expect(closeCashRegister).toHaveBeenCalledWith("7", 150_000);
    expect(result.current.isConfirmOpen).toBe(false);
  });

  it("does nothing on confirm when no amount is pending", () => {
    const { result } = renderConfirmation();

    act(() => result.current.confirmClose());

    expect(closeCashRegister).not.toHaveBeenCalled();
  });

  it("keeps the dialog open while the close request is in flight", async () => {
    closeCashRegister.mockReturnValue(new Promise(() => {}));
    const { result } = renderConfirmation();

    act(() => result.current.requestClose(150_000));
    act(() => result.current.confirmClose());
    await waitFor(() => expect(result.current.isClosing).toBe(true));

    act(() => result.current.handleConfirmOpenChange(false));
    act(() => result.current.requestClose(90_000));
    act(() => result.current.confirmClose());

    expect(result.current.isConfirmOpen).toBe(true);
    expect(result.current.pendingCountedAmount).toBe(150_000);
    expect(closeCashRegister).toHaveBeenCalledTimes(1);
  });

  it("lets the user dismiss the dialog when nothing is in flight", () => {
    const { result } = renderConfirmation();

    act(() => result.current.requestClose(150_000));
    act(() => result.current.handleConfirmOpenChange(false));

    expect(result.current.isConfirmOpen).toBe(false);
  });
});
