import {
  addCalendarDays,
  formatCalendarDay,
  parseCalendarDay,
} from "@/shared/utils/calendar-day";

import type {
  DashboardGranularity,
  DashboardPeriod,
  DashboardPreset,
  DashboardRangeFilters,
} from "../types/dashboard";

/** Period options of the toolbar (all of them end today, inclusive). */
export const DASHBOARD_PRESETS = [
  { value: "7d", label: "7 días", days: 7 },
  { value: "30d", label: "30 días", days: 30 },
  { value: "90d", label: "90 días", days: 90 },
] as const satisfies ReadonlyArray<{ value: DashboardPreset; label: string; days: number }>;

/** The backend rejects (400) daily series longer than this. */
export const DASHBOARD_MAX_DAILY_RANGE_DAYS = 366;

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

const shortDateFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const periodDateFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function toUtcMidnight(calendarDay: string): Date {
  const utcMidnight = parseCalendarDay(calendarDay);

  if (!utcMidnight) {
    throw new Error(`Invalid calendar day: ${calendarDay}`);
  }

  return utcMidnight;
}

function formatParts(formatter: Intl.DateTimeFormat, calendarDay: string): string {
  // Joined by hand: es-CO inserts «de» between the parts.
  return formatter
    .formatToParts(toUtcMidnight(calendarDay))
    .filter((part) => part.type !== "literal")
    .map((part) => part.value.replace(/\.$/, ""))
    .join(" ");
}

/** Range of a preset ending on `businessToday` (a Bogota calendar day). */
export function getDashboardPresetRange(
  preset: DashboardPreset,
  businessToday: string,
): DashboardRangeFilters {
  const presetOption =
    DASHBOARD_PRESETS.find((option) => option.value === preset) ?? DASHBOARD_PRESETS[1];
  const startDate = addCalendarDays(businessToday, -(presetOption.days - 1));

  if (!startDate) {
    throw new Error(`Invalid business day: ${businessToday}`);
  }

  return { startDate, endDate: businessToday };
}

/** Days covered by an inclusive range. */
export function countRangeDays(range: DashboardPeriod): number {
  const spanMilliseconds =
    toUtcMidnight(range.endDate).getTime() - toUtcMidnight(range.startDate).getTime();

  return Math.round(spanMilliseconds / MILLISECONDS_PER_DAY) + 1;
}

/** «3 dic». */
export function formatShortDate(calendarDay: string): string {
  return formatParts(shortDateFormatter, calendarDay);
}

/** «3 dic 2026 – 2 ene 2027». */
export function formatDashboardPeriod(period: DashboardPeriod): string {
  return `${formatParts(periodDateFormatter, period.startDate)} – ${formatParts(
    periodDateFormatter,
    period.endDate,
  )}`;
}

/**
 * Week/month buckets start on Monday / the 1st, which may precede the
 * period: the first bucket only holds data from the period start.
 */
function clampToPeriodStart(bucketDate: string, period: DashboardPeriod): string {
  return bucketDate < period.startDate ? period.startDate : bucketDate;
}

/** Axis label of a bucket («12 nov»). */
export function formatBucketAxisLabel(bucketDate: string, period: DashboardPeriod): string {
  return formatShortDate(clampToPeriodStart(bucketDate, period));
}

const BUCKET_LABEL_PREFIX: Record<Exclude<DashboardGranularity, "day">, string> = {
  week: "Semana desde el",
  month: "Mes desde el",
};

/** Screen-reader label of a bucket («Semana desde el 12 de noviembre de 2026»). */
export function formatBucketAccessibleLabel(
  bucketDate: string,
  granularity: DashboardGranularity,
  period: DashboardPeriod,
): string {
  const fromDay = clampToPeriodStart(bucketDate, period);
  const longDay = formatCalendarDay(fromDay) ?? fromDay;

  return granularity === "day" ? longDay : `${BUCKET_LABEL_PREFIX[granularity]} ${longDay}`;
}

/** «por día», «por semana», «por mes». */
export const GRANULARITY_NOUN: Record<DashboardGranularity, string> = {
  day: "día",
  week: "semana",
  month: "mes",
};
