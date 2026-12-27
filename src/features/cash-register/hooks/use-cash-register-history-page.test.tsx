import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CashRegisterHistoryItem } from "@/features/cash-register/types/cash-register.type";
import { createTestQueryClient } from "@/shared/test/render";

import { useCashRegisterHistoryPage } from "./use-cash-register-history-page";

const { getCashRegisters, getOpenCashRegister } = vi.hoisted(() => ({
  getCashRegisters: vi.fn(),
  getOpenCashRegister: vi.fn(),
}));

vi.mock("@/features/cash-register/api/cash-register.api", () => ({
  getCashRegisters,
  getOpenCashRegister,
}));

const openRegister: CashRegisterHistoryItem = {
  id: "c03",
  registerNumber: 12,
  initialAmount: 80_000,
  openedAt: "2026-11-03T12:00:00Z",
  status: "OPEN",
  closedAt: null,
  expectedAmount: null,
  countedAmount: null,
};

const registerWithoutStatus: CashRegisterHistoryItem = {
  id: "c02",
  registerNumber: 12,
  initialAmount: 70_000,
  openedAt: "2026-11-02T12:00:00Z",
  closedAt: "2026-11-02T14:00:00Z",
  expectedAmount: 100_000,
  countedAmount: 100_000,
};

const closedRegister: CashRegisterHistoryItem = {
  id: "c01",
  registerNumber: 12,
  initialAmount: 60_000,
  openedAt: "2026-11-01T12:00:00Z",
  status: "CLOSED",
  closedAt: "2026-11-01T14:00:00Z",
  expectedAmount: 100_000,
  countedAmount: 95_000,
};

function renderHistoryPage() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCashRegisterHistoryPage(), { wrapper });
}

async function renderLoadedHistoryPage() {
  const rendered = renderHistoryPage();
  await waitFor(() =>
    expect(rendered.result.current.historyQuery.isSuccess).toBe(true),
  );
  await waitFor(() =>
    expect(rendered.result.current.rows[1].resolvedStatus).toBeDefined(),
  );
  return rendered;
}

describe("useCashRegisterHistoryPage", () => {
  beforeEach(() => {
    getCashRegisters.mockReset();
    getOpenCashRegister.mockReset();
    getCashRegisters.mockResolvedValue([
      openRegister,
      registerWithoutStatus,
      closedRegister,
    ]);
    getOpenCashRegister.mockResolvedValue({
      id: "c03",
      registerNumber: 12,
      initialAmount: 80_000,
      openedAt: "2026-11-03T12:00:00Z",
    });
  });

  it("resolves a missing status from the open cash register", async () => {
    const { result } = await renderLoadedHistoryPage();

    expect(result.current.rows.map((row) => row.resolvedStatus)).toEqual([
      "OPEN",
      "CLOSED",
      "CLOSED",
    ]);
  });

  it("leaves a missing status unresolved while the open register is unknown", async () => {
    getOpenCashRegister.mockReturnValue(new Promise(() => {}));
    const { result } = renderHistoryPage();

    await waitFor(() =>
      expect(result.current.historyQuery.isSuccess).toBe(true),
    );
    expect(result.current.rows[1].resolvedStatus).toBeUndefined();
  });

  it("counts open and closed registers and finds the latest closing date", async () => {
    const { result } = await renderLoadedHistoryPage();

    expect(result.current.openCount).toBe(1);
    expect(result.current.closedCount).toBe(2);
    expect(result.current.lastClosedAt).toEqual(
      new Date("2026-11-02T14:00:00Z"),
    );
  });

  it("filters the rows by the selected status", async () => {
    const { result } = await renderLoadedHistoryPage();

    expect(result.current.statusFilter).toBe("all");
    expect(result.current.filteredRows).toHaveLength(3);

    act(() => result.current.setStatusFilter("open"));
    expect(result.current.filteredRows.map((row) => row.id)).toEqual(["c03"]);

    act(() => result.current.setStatusFilter("closed"));
    expect(result.current.filteredRows.map((row) => row.id)).toEqual([
      "c02",
      "c01",
    ]);
  });

  it("opens the detail for the selected register and closes it keeping the selection", async () => {
    const { result } = await renderLoadedHistoryPage();

    expect(result.current.isDetailOpen).toBe(false);
    expect(result.current.selectedRegister).toBeNull();

    act(() => result.current.handleSelectRegister(result.current.rows[2]));
    expect(result.current.isDetailOpen).toBe(true);
    expect(result.current.selectedRegister?.id).toBe("c01");

    act(() => result.current.handleCloseDetail());
    expect(result.current.isDetailOpen).toBe(false);
    expect(result.current.selectedRegister?.id).toBe("c01");
  });
});
