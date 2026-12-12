import { describe, expect, it } from "vitest";

import {
  countRangeDays,
  DASHBOARD_MAX_DAILY_RANGE_DAYS,
  DASHBOARD_PRESETS,
  formatBucketAccessibleLabel,
  formatBucketAxisLabel,
  formatDashboardPeriod,
  formatShortDate,
  getDashboardPresetRange,
} from "./dashboard-period";

const period = { startDate: "2026-11-12", endDate: "2026-12-11" };

describe("getDashboardPresetRange", () => {
  it("ends on the given Bogota day (inclusive) and spans exactly the preset days", () => {
    expect(getDashboardPresetRange("7d", "2026-12-09")).toEqual({
      startDate: "2026-12-03",
      endDate: "2026-12-09",
    });
    expect(getDashboardPresetRange("30d", "2026-12-09")).toEqual({
      startDate: "2026-11-10",
      endDate: "2026-12-09",
    });
    expect(getDashboardPresetRange("90d", "2026-12-09")).toEqual({
      startDate: "2026-09-11",
      endDate: "2026-12-09",
    });
  });

  it("crosses year boundaries", () => {
    expect(getDashboardPresetRange("7d", "2027-01-02")).toEqual({
      startDate: "2026-12-27",
      endDate: "2027-01-02",
    });
  });

  it("every preset stays inside the server limit for daily series (366 days)", () => {
    for (const preset of DASHBOARD_PRESETS) {
      const range = getDashboardPresetRange(preset.value, "2028-12-31");

      expect(countRangeDays(range)).toBe(preset.days);
      expect(countRangeDays(range)).toBeLessThanOrEqual(DASHBOARD_MAX_DAILY_RANGE_DAYS);
    }
  });
});

describe("dashboard date labels", () => {
  it("short and period labels without the «de» of es-CO", () => {
    expect(formatShortDate("2026-12-03")).toBe("3 dic");
    expect(formatDashboardPeriod({ startDate: "2026-12-03", endDate: "2027-01-02" })).toBe(
      "3 dic 2026 – 2 ene 2027",
    );
  });

  it("the axis label of a bucket that starts before the period shows the period start", () => {
    // Week buckets start on Monday: 2026-11-09 precedes the period start.
    expect(formatBucketAxisLabel("2026-11-09", period)).toBe("12 nov");
    expect(formatBucketAxisLabel("2026-11-16", period)).toBe("16 nov");
  });

  it("accessible labels read human dates, never raw ISO days", () => {
    expect(formatBucketAccessibleLabel("2026-11-13", "day", period)).toBe(
      "13 de noviembre de 2026",
    );
    expect(formatBucketAccessibleLabel("2026-11-09", "week", period)).toBe(
      "Semana desde el 12 de noviembre de 2026",
    );
    expect(formatBucketAccessibleLabel("2026-11-16", "week", period)).toBe(
      "Semana desde el 16 de noviembre de 2026",
    );
    expect(formatBucketAccessibleLabel("2026-11-01", "month", period)).toBe(
      "Mes desde el 12 de noviembre de 2026",
    );
    expect(formatBucketAccessibleLabel("2026-12-01", "month", period)).toBe(
      "Mes desde el 01 de diciembre de 2026",
    );
  });
});
