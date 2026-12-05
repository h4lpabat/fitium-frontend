import { useEffect, useState } from "react";

/** Current date and time, refreshed every `refreshIntervalMs` milliseconds. */
export function useCurrentDateTime(refreshIntervalMs: number): Date {
  const [currentDateTime, setCurrentDateTime] = useState(() => new Date());

  useEffect(() => {
    const intervalId = window.setInterval(
      () => setCurrentDateTime(new Date()),
      refreshIntervalMs,
    );

    return () => window.clearInterval(intervalId);
  }, [refreshIntervalMs]);

  return currentDateTime;
}
