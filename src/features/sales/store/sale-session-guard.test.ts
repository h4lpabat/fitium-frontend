import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useAuthStore } from "@/features/auth";

import { getSaleAttemptStore, simulateSaleAttemptPageReload } from "../hooks/sale-attempt-store";
import { OPEN_REGISTER_ID } from "../test/create-sale-fixtures";
import { buildProductEntry } from "../test/sale-cart-fixtures";
import { resetSaleDraft, useSaleDraftStore } from "./sale-draft-store";
import { registerSaleSessionGuard } from "./sale-session-guard";

const sessionOf = (userId: string) => ({
  accessToken: `access-${userId}`,
  refreshToken: `refresh-${userId}`,
  user: { id: userId, name: userId },
});

function storeAttemptOf(userId: string) {
  getSaleAttemptStore().setRecord({
    status: "checking",
    attempt: {
      idempotencyKey: "attempt-key-1",
      request: {
        paymentType: "CASH",
        body: { cashRegisterId: OPEN_REGISTER_ID, items: [], paymentMethod: "CASH" },
      },
      knownSaleIds: [],
      userId,
      sentAtMilliseconds: 0,
      calendarDay: "2026-12-09",
    },
  });
}

let unregisterGuard: () => void = () => undefined;

beforeEach(() => {
  sessionStorage.clear();
  simulateSaleAttemptPageReload();
  resetSaleDraft();
  useAuthStore.getState().setSession(sessionOf("cashier-a"));
});

afterEach(() => {
  unregisterGuard();
});

describe("sale session guard", () => {
  it("remembers who built the cart", () => {
    useSaleDraftStore.getState().addEntry(buildProductEntry());

    expect(useSaleDraftStore.getState().ownerUserId).toBe("cashier-a");
  });

  it("empties the cart on a voluntary logout but keeps an unsettled sale's lock", () => {
    unregisterGuard = registerSaleSessionGuard();
    useSaleDraftStore.getState().addEntry(buildProductEntry());
    storeAttemptOf("cashier-a");

    useAuthStore.getState().clearSession();

    expect(useSaleDraftStore.getState().lines).toEqual([]);
    expect(getSaleAttemptStore().getRecord()?.status).toBe("checking");
  });

  it("keeps cart and lock when the same cashier's session expires and they log in again", () => {
    unregisterGuard = registerSaleSessionGuard();
    useSaleDraftStore.getState().addEntry(buildProductEntry());
    storeAttemptOf("cashier-a");

    useAuthStore.getState().clearSession("expired");
    useAuthStore.getState().setSession(sessionOf("cashier-a"));

    expect(useSaleDraftStore.getState().lines).toHaveLength(1);
    expect(getSaleAttemptStore().getRecord()?.status).toBe("checking");
  });

  it("discards another cashier's cart and pending sale when a different user logs in", () => {
    unregisterGuard = registerSaleSessionGuard();
    useSaleDraftStore.getState().addEntry(buildProductEntry());
    storeAttemptOf("cashier-a");

    useAuthStore.getState().clearSession("expired");
    useAuthStore.getState().setSession(sessionOf("cashier-b"));

    expect(useSaleDraftStore.getState().lines).toEqual([]);
    expect(getSaleAttemptStore().getRecord()).toBeUndefined();
  });

  it("on start, discards a stored cart of a user other than the one logged in", () => {
    useSaleDraftStore.getState().addEntry(buildProductEntry());
    useAuthStore.getState().setSession(sessionOf("cashier-b"));

    unregisterGuard = registerSaleSessionGuard();

    expect(useSaleDraftStore.getState().lines).toEqual([]);
  });
});
