import { describe, expect, it } from "vitest";

import type { CashRegisterHistoryItem } from "@/features/cash-register";

import {
  getCashRegistersOpenOnDay,
  isCashRegisterOpenOnDay,
} from "./sale-list-cash-registers";

function buildCashRegister(
  id: string,
  openedAt: string,
  closedAt: string | null,
): CashRegisterHistoryItem {
  return { id, registerNumber: 12, initialAmount: 0, openedAt, closedAt };
}

const sameDayRegister = buildCashRegister(
  "A",
  "2026-12-10T13:00:00Z",
  "2026-12-10T22:00:00Z",
);
// Opened at 23:30 of December 9 in Bogota.
const overnightRegister = buildCashRegister(
  "B",
  "2026-12-10T04:30:00Z",
  "2026-12-10T15:00:00Z",
);
const stillOpenRegister = buildCashRegister("C", "2026-12-08T14:00:00Z", null);
const unreadableOpeningRegister = buildCashRegister("D", "not-a-date", null);
const unreadableClosingRegister = buildCashRegister(
  "E",
  "2026-12-08T14:00:00Z",
  "not-a-date",
);

const history = [
  sameDayRegister,
  overnightRegister,
  stillOpenRegister,
  unreadableOpeningRegister,
];

describe("cash registers open on a business day", () => {
  it("keeps registers open at any moment of the day, in input order", () => {
    expect(getCashRegistersOpenOnDay(history, "2026-12-10")).toEqual([
      sameDayRegister,
      overnightRegister,
      stillOpenRegister,
    ]);
  });

  it("includes a register opened before Bogota midnight on its opening day", () => {
    expect(getCashRegistersOpenOnDay(history, "2026-12-09")).toEqual([
      overnightRegister,
      stillOpenRegister,
    ]);
  });

  it("treats a register without closedAt as open from its opening day on", () => {
    expect(getCashRegistersOpenOnDay(history, "2026-12-12")).toEqual([
      stillOpenRegister,
    ]);
  });

  it("excludes days before the opening", () => {
    expect(getCashRegistersOpenOnDay(history, "2026-12-07")).toEqual([]);
  });

  it("treats an unreadable closedAt as still open", () => {
    expect(
      isCashRegisterOpenOnDay(unreadableClosingRegister, "2026-12-11"),
    ).toBe(true);
  });

  it("excludes a register with an unreadable openedAt", () => {
    expect(
      isCashRegisterOpenOnDay(unreadableOpeningRegister, "2026-12-10"),
    ).toBe(false);
  });
});
