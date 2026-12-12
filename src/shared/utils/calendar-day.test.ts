import { describe, expect, it } from "vitest";

import {
  addCalendarDays,
  calendarDayToLocalDate,
  formatCalendarDay,
  getBusinessCalendarDay,
  getNextBusinessDayStart,
  localDateToCalendarDay,
  parseCalendarDay,
} from "./calendar-day";

// Every expectation here is independent of the machine time zone: run the
// suite with TZ=UTC and TZ=America/Bogota to check it.
describe("getBusinessCalendarDay", () => {
  it("returns the America/Bogota calendar day of an instant", () => {
    expect(getBusinessCalendarDay(new Date("2026-11-14T04:59:59Z"))).toBe(
      "2026-11-13",
    );
    expect(getBusinessCalendarDay(new Date("2026-11-14T05:00:00Z"))).toBe(
      "2026-11-14",
    );
  });

  it("changes month and year at Bogota midnight, not at UTC midnight", () => {
    expect(getBusinessCalendarDay(new Date("2027-01-01T03:00:00Z"))).toBe(
      "2026-12-31",
    );
    expect(getBusinessCalendarDay(new Date("2027-01-01T05:00:00Z"))).toBe(
      "2027-01-01",
    );
  });
});

describe("parseCalendarDay", () => {
  it("parses a YYYY-MM-DD day as UTC midnight", () => {
    expect(parseCalendarDay("2024-02-29")?.toISOString()).toBe(
      "2024-02-29T00:00:00.000Z",
    );
  });

  it("rejects malformed or nonexistent days", () => {
    expect(parseCalendarDay("2026-02-30")).toBeNull();
    expect(parseCalendarDay("2026-2-3")).toBeNull();
    expect(parseCalendarDay("2026-12-01T00:00:00Z")).toBeNull();
    expect(parseCalendarDay("")).toBeNull();
  });
});

describe("addCalendarDays", () => {
  it("adds and subtracts days across months, years and leap days", () => {
    expect(addCalendarDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addCalendarDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addCalendarDays("2026-12-01", -1)).toBe("2026-11-30");
    expect(addCalendarDays("2026-12-08", 30)).toBe("2027-01-07");
  });

  it("returns null for an invalid day", () => {
    expect(addCalendarDays("2026-02-31", 1)).toBeNull();
  });
});

describe("local date conversions (date pickers)", () => {
  it("reads the calendar day the user picked from a local Date", () => {
    expect(localDateToCalendarDay(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(localDateToCalendarDay(new Date(2026, 11, 31, 23, 59))).toBe(
      "2026-12-31",
    );
  });

  it("builds a local Date for a calendar day and round-trips it", () => {
    const localDate = calendarDayToLocalDate("2026-12-08");

    expect(localDate?.getFullYear()).toBe(2026);
    expect(localDate?.getMonth()).toBe(11);
    expect(localDate?.getDate()).toBe(8);
    expect(localDate && localDateToCalendarDay(localDate)).toBe("2026-12-08");
    expect(calendarDayToLocalDate("2026-02-30")).toBeNull();
  });
});

describe("formatCalendarDay", () => {
  it("formats the day itself, never shifted by the time zone", () => {
    expect(formatCalendarDay("2026-12-01")).toBe("01 de diciembre de 2026");
    expect(formatCalendarDay("2027-01-01")).toBe("01 de enero de 2027");
  });

  it("returns null for an invalid day", () => {
    expect(formatCalendarDay("2026-13-01")).toBeNull();
  });
});

describe("getNextBusinessDayStart", () => {
  it("is the next 00:00 in Bogota (05:00Z), even one millisecond before it", () => {
    expect(
      getNextBusinessDayStart(new Date("2026-12-11T04:59:59.999Z")).toISOString(),
    ).toBe("2026-12-11T05:00:00.000Z");
  });

  it("at exactly Bogota midnight it is the following midnight", () => {
    expect(
      getNextBusinessDayStart(new Date("2026-12-11T05:00:00.000Z")).toISOString(),
    ).toBe("2026-12-12T05:00:00.000Z");
  });

  it("crosses month and year boundaries", () => {
    expect(
      getNextBusinessDayStart(new Date("2026-12-31T20:00:00.000Z")).toISOString(),
    ).toBe("2027-01-01T05:00:00.000Z");
  });
});
