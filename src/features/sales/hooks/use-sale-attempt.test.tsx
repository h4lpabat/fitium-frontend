import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestQueryClient } from "@/shared/test/render";

import { OPEN_REGISTER_ID } from "../test/create-sale-fixtures";
import {
  getSaleAttemptStore,
  simulateSaleAttemptPageReload,
  type SaleAttempt,
} from "./sale-attempt-store";
import { useSaleAttempt } from "./use-sale-attempt";

const { checkUncertainSale } = vi.hoisted(() => ({ checkUncertainSale: vi.fn() }));

vi.mock("@/features/sales/hooks/check-uncertain-sale", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./check-uncertain-sale")>()),
  checkUncertainSale,
}));

const attempt: SaleAttempt = {
  request: {
    paymentType: "CASH",
    body: { cashRegisterId: OPEN_REGISTER_ID, items: [], paymentMethod: "CASH" },
  },
  idempotencyKey: "attempt-key-1",
  knownSaleIds: [],
  userId: "user-1",
  sentAtMilliseconds: 0,
  calendarDay: "2026-12-09",
};

function renderSaleAttempt() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useSaleAttempt(), { wrapper });

  return { result, queryClient, store: getSaleAttemptStore() };
}

beforeEach(() => {
  checkUncertainSale.mockReset();
  sessionStorage.clear();
  simulateSaleAttemptPageReload();
});

describe("useSaleAttempt", () => {
  it("is idle and unlocked without an attempt", () => {
    const { result } = renderSaleAttempt();

    expect(result.current.status).toBe("idle");
    expect(result.current.isSubmitLocked).toBe(false);
  });

  it("locks selling while the outcome is checked, and checks again only after a failed check", () => {
    const { result, queryClient, store } = renderSaleAttempt();

    act(() => store.setRecord({ status: "checking", attempt }));
    expect(result.current.isSubmitLocked).toBe(true);
    act(() => result.current.checkAgain());
    expect(checkUncertainSale).not.toHaveBeenCalled();

    act(() => store.setRecord({ status: "check-failed", attempt }));
    expect(result.current.isSubmitLocked).toBe(true);
    act(() => result.current.checkAgain());
    expect(checkUncertainSale).toHaveBeenCalledWith(queryClient, attempt);
  });

  it("exposes the found sale and forgets settled answers on dismiss", () => {
    const { result, store } = renderSaleAttempt();

    act(() => store.setRecord({ status: "registered", attempt, saleId: "sale-9" }));
    expect(result.current.registeredSaleId).toBe("sale-9");
    expect(result.current.isSubmitLocked).toBe(false);

    act(() => result.current.dismiss());
    expect(store.getRecord()).toBeUndefined();

    act(() => store.setRecord({ status: "checking", attempt }));
    act(() => result.current.dismiss());
    expect(store.getRecord()?.status).toBe("checking");
  });

  it("forgets only a «not registered» answer when the sale is edited", () => {
    const { result, store } = renderSaleAttempt();

    act(() => store.setRecord({ status: "registered", attempt, saleId: "sale-9" }));
    act(() => result.current.forgetNotRegistered());
    expect(store.getRecord()?.status).toBe("registered");

    act(() => store.setRecord({ status: "not-registered", attempt }));
    act(() => result.current.forgetNotRegistered());
    expect(store.getRecord()).toBeUndefined();
  });

  it("resumes once the check of a sale a previous page load left unsettled (reload while sending)", () => {
    getSaleAttemptStore().setRecord({ status: "sending", attempt });
    simulateSaleAttemptPageReload();

    const { result, queryClient } = renderSaleAttempt();
    renderSaleAttempt();

    expect(result.current.isSubmitLocked).toBe(true);
    expect(checkUncertainSale).toHaveBeenCalledTimes(1);
    expect(checkUncertainSale).toHaveBeenCalledWith(queryClient, attempt);
  });

  it("does not check a sale this page is still sending", () => {
    getSaleAttemptStore().setRecord({ status: "sending", attempt });

    renderSaleAttempt();

    expect(checkUncertainSale).not.toHaveBeenCalled();
  });

  it("asks before leaving the page while the sale's outcome is unknown", () => {
    const { result } = renderSaleAttempt();
    const idleUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(idleUnload);
    expect(idleUnload.defaultPrevented).toBe(false);

    act(() => getSaleAttemptStore().setRecord({ status: "sending", attempt }));
    expect(result.current.isSubmitLocked).toBe(true);
    const lockedUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(lockedUnload);

    expect(lockedUnload.defaultPrevented).toBe(true);
  });
});
