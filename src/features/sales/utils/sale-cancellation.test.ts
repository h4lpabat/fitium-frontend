import { describe, expect, it } from "vitest";

import { getSaleCancellationAvailability } from "./sale-cancellation";

const openSale = { status: "PAID", cashRegisterId: "cash-1" } as const;

describe("getSaleCancellationAvailability (backend: only while the sale's register is open)", () => {
  it("allows cancelling while the sale's own register is the open one", () => {
    expect(
      getSaleCancellationAvailability(openSale, {
        isChecking: false,
        hasCheckFailed: false,
        openRegisterId: "cash-1",
      }),
    ).toBe("allowed");
  });

  it("allows a pending installments sale too", () => {
    expect(
      getSaleCancellationAvailability(
        { status: "PENDING", cashRegisterId: "cash-1" },
        { isChecking: false, hasCheckFailed: false, openRegisterId: "cash-1" },
      ),
    ).toBe("allowed");
  });

  it("never offers it for an already cancelled sale, whatever the register", () => {
    expect(
      getSaleCancellationAvailability(
        { status: "CANCELLED", cashRegisterId: "cash-1" },
        { isChecking: true, hasCheckFailed: true, openRegisterId: "cash-1" },
      ),
    ).toBe("already-cancelled");
  });

  it("is closed when another register is open now", () => {
    expect(
      getSaleCancellationAvailability(openSale, {
        isChecking: false,
        hasCheckFailed: false,
        openRegisterId: "cash-2",
      }),
    ).toBe("register-closed");
  });

  it("is closed when no register is open", () => {
    expect(
      getSaleCancellationAvailability(openSale, {
        isChecking: false,
        hasCheckFailed: false,
        openRegisterId: null,
      }),
    ).toBe("register-closed");
  });

  it("waits while the open register is being checked", () => {
    expect(
      getSaleCancellationAvailability(openSale, {
        isChecking: true,
        hasCheckFailed: false,
        openRegisterId: undefined,
      }),
    ).toBe("checking");
  });

  it("reports a failed check instead of guessing", () => {
    expect(
      getSaleCancellationAvailability(openSale, {
        isChecking: false,
        hasCheckFailed: true,
        openRegisterId: undefined,
      }),
    ).toBe("check-failed");
  });
});
