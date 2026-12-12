import { useEffect, useState } from "react";

import {
  getBusinessCalendarDay,
  getNextBusinessDayStart,
} from "@/shared/utils/calendar-day";

/** Small margin so the timer never fires a hair before midnight. */
const MIDNIGHT_MARGIN_MILLISECONDS = 50;

/**
 * Today's Bogota calendar day (`YYYY-MM-DD`) that keeps itself current: it
 * changes at midnight on its own, and is re-read when the window regains
 * focus or becomes visible (timers do not run while the computer sleeps).
 */
export function useBusinessToday(): string {
  const [businessToday, setBusinessToday] = useState(() =>
    getBusinessCalendarDay(),
  );

  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout> | undefined;

    function syncBusinessToday() {
      clearTimeout(midnightTimer);
      setBusinessToday(getBusinessCalendarDay());

      const millisecondsUntilMidnight =
        getNextBusinessDayStart().getTime() - Date.now();
      midnightTimer = setTimeout(
        syncBusinessToday,
        millisecondsUntilMidnight + MIDNIGHT_MARGIN_MILLISECONDS,
      );
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        syncBusinessToday();
      }
    }

    syncBusinessToday();
    window.addEventListener("focus", syncBusinessToday);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearTimeout(midnightTimer);
      window.removeEventListener("focus", syncBusinessToday);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return businessToday;
}
