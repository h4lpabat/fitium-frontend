import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";
import type { CashRegisterCloseDetail } from "@/features/cash-register/types/cash-register.type";

import {
  getCloseCashRegisterLoadErrorMessage,
  useCloseCashRegisterDetailQuery,
} from "./use-close-cash-register-detail-query";

const { getCashRegisterCloseDetail, getCashRegisterErrorMessage } = vi.hoisted(
  () => ({
    getCashRegisterCloseDetail: vi.fn(),
    getCashRegisterErrorMessage: vi.fn(),
  }),
);

vi.mock("@/features/cash-register/api/cash-register.api", () => ({
  getCashRegisterCloseDetail,
  getCashRegisterErrorMessage,
}));

const openRegister: CashRegisterCloseDetail = {
  id: "7",
  registerNumber: 12,
  initialAmount: 100_000,
  openedAt: "2026-11-20T13:00:00.000Z",
  status: "OPEN",
  closedAt: null,
  cashMovement: 50_000,
  expectedAmount: 150_000,
  countedAmount: null,
};

function renderDetailQuery(cashRegisterId: string) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useCloseCashRegisterDetailQuery(cashRegisterId),
    { wrapper },
  );
  return { result, queryClient };
}

describe("useCloseCashRegisterDetailQuery", () => {
  beforeEach(() => {
    getCashRegisterCloseDetail.mockReset();
  });

  it("loads the cash register detail under the detail query key", async () => {
    getCashRegisterCloseDetail.mockResolvedValue(openRegister);
    const { result, queryClient } = renderDetailQuery("7");

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(openRegister);
    expect(getCashRegisterCloseDetail).toHaveBeenCalledWith("7");
    expect(queryClient.getQueryData(["cash-registers", "detail", "7"])).toEqual(
      openRegister,
    );
  });

  it("stays idle without calling the server when there is no id", () => {
    const { result } = renderDetailQuery("");

    expect(result.current.fetchStatus).toBe("idle");
    expect(result.current.isPending).toBe(true);
    expect(getCashRegisterCloseDetail).not.toHaveBeenCalled();
  });

  it("does not retry a failed lookup", async () => {
    getCashRegisterCloseDetail.mockRejectedValue(new Error("not found"));
    const { result } = renderDetailQuery("7");

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(getCashRegisterCloseDetail).toHaveBeenCalledTimes(1);
  });

  it("translates a load error with the connection fallback", () => {
    const loadError = new Error("offline");
    getCashRegisterErrorMessage.mockReturnValue("Sin conexión");

    expect(getCloseCashRegisterLoadErrorMessage(loadError)).toBe(
      "Sin conexión",
    );
    expect(getCashRegisterErrorMessage).toHaveBeenCalledWith(
      loadError,
      "Revisa tu conexión e inténtalo de nuevo.",
    );
  });
});
