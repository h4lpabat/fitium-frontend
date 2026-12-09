import { useState } from "react";

/**
 * The value, or the last defined one when it becomes `undefined`. A failed
 * query has no data of its own (not even placeholder data), so catalogs read
 * from it (e.g. the plans of a select) would otherwise disappear.
 */
export function useLastKnownValue<TValue>(
  value: TValue | undefined,
): TValue | undefined {
  const [lastKnownValue, setLastKnownValue] = useState(value);

  // Adjusting state during render (React's "previous render" pattern).
  if (value !== undefined && value !== lastKnownValue) {
    setLastKnownValue(value);
  }

  return value ?? lastKnownValue;
}
