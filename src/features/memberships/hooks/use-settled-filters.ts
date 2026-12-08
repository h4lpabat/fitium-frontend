import { useState } from "react";

type SettledQueryState = {
  isSuccess: boolean;
  isPlaceholderData: boolean;
};

/**
 * Filters that match the data on screen. While a new server filter loads,
 * `keepPreviousData` keeps the previous data: applying the new filters to it
 * would show wrong rows (or a false empty state), so the filters that
 * produced that data are returned instead until the new data arrives.
 */
export function useSettledFilters<TFilters>(
  appliedFilters: TFilters,
  { isSuccess, isPlaceholderData }: SettledQueryState,
): TFilters {
  const [settledFilters, setSettledFilters] = useState(appliedFilters);

  // Adjusting state during render (React's "previous render" pattern).
  if (isSuccess && !isPlaceholderData && settledFilters !== appliedFilters) {
    setSettledFilters(appliedFilters);
  }

  return isPlaceholderData ? settledFilters : appliedFilters;
}
