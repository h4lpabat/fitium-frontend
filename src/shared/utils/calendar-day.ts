/**
 * Calendar days (`YYYY-MM-DD`) in the business time zone, America/Bogota.
 *
 * Colombia uses a fixed UTC-5 offset with no daylight saving time, so the
 * offset is constant: the result never depends on the machine time zone or on
 * the ICU data of the runtime. Same convention as the backend
 * (`src/shared/bogota-date.ts`).
 */
const BUSINESS_UTC_OFFSET_MILLISECONDS = -5 * 60 * 60 * 1000;

const CALENDAR_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const calendarDayFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function padTwoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

function toUtcCalendarDay(utcMidnight: Date): string {
  return `${utcMidnight.getUTCFullYear()}-${padTwoDigits(utcMidnight.getUTCMonth() + 1)}-${padTwoDigits(utcMidnight.getUTCDate())}`;
}

/** Calendar day in Bogota of an instant (by default, now). */
export function getBusinessCalendarDay(instant: Date = new Date()): string {
  return toUtcCalendarDay(
    new Date(instant.getTime() + BUSINESS_UTC_OFFSET_MILLISECONDS),
  );
}

/** Instant of the next 00:00 in Bogota after `instant` (strictly later). */
export function getNextBusinessDayStart(instant: Date = new Date()): Date {
  const businessClock = new Date(
    instant.getTime() + BUSINESS_UTC_OFFSET_MILLISECONDS,
  );
  const nextUtcMidnight = Date.UTC(
    businessClock.getUTCFullYear(),
    businessClock.getUTCMonth(),
    businessClock.getUTCDate() + 1,
  );

  return new Date(nextUtcMidnight - BUSINESS_UTC_OFFSET_MILLISECONDS);
}

/** `YYYY-MM-DD` as a `Date` at 00:00Z; `null` if malformed or nonexistent. */
export function parseCalendarDay(value: string): Date | null {
  const match = CALENDAR_DAY_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const dayOfMonth = Number(match[3]);
  const utcMidnight = new Date(Date.UTC(year, monthIndex, dayOfMonth));

  if (
    utcMidnight.getUTCFullYear() !== year ||
    utcMidnight.getUTCMonth() !== monthIndex ||
    utcMidnight.getUTCDate() !== dayOfMonth
  ) {
    return null;
  }

  return utcMidnight;
}

/** Adds (or subtracts) days to a calendar day; `null` if it is invalid. */
export function addCalendarDays(value: string, days: number): string | null {
  const utcMidnight = parseCalendarDay(value);

  if (!utcMidnight) {
    return null;
  }

  utcMidnight.setUTCDate(utcMidnight.getUTCDate() + days);

  return toUtcCalendarDay(utcMidnight);
}

/** Calendar day the user picked in a date picker (local `Date` fields). */
export function localDateToCalendarDay(localDate: Date): string {
  return `${localDate.getFullYear()}-${padTwoDigits(localDate.getMonth() + 1)}-${padTwoDigits(localDate.getDate())}`;
}

/** Local `Date` (00:00) showing a calendar day in a date picker. */
export function calendarDayToLocalDate(value: string): Date | null {
  const utcMidnight = parseCalendarDay(value);

  return utcMidnight
    ? new Date(
        utcMidnight.getUTCFullYear(),
        utcMidnight.getUTCMonth(),
        utcMidnight.getUTCDate(),
      )
    : null;
}

/** Long Spanish label ("01 de diciembre de 2026"); `null` if invalid. */
export function formatCalendarDay(value: string): string | null {
  const utcMidnight = parseCalendarDay(value);

  return utcMidnight ? calendarDayFormatter.format(utcMidnight) : null;
}
