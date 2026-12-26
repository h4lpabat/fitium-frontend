import { useMemo, useState } from "react";

import { useBusinessToday } from "@/shared/hooks/use-business-today";

import type { ExpiredRange } from "../types/membership";
import { getExpiredMembershipsRequestFilters } from "../utils/membership";

const DEFAULT_RANGE: ExpiredRange = 30;
export const LONGEST_EXPIRED_RANGE: ExpiredRange = 365;

/**
 * Draft and applied range of "Membresías vencidas", counted back from today
 * in Bogota. "Today" keeps itself current: the front desk leaves the page
 * open overnight and must see who expired the day before.
 */
export function useExpiredMembershipFilters() {
  const businessToday = useBusinessToday();
  const [draftRange, setDraftRange] = useState<ExpiredRange>(DEFAULT_RANGE);
  const [appliedRange, setAppliedRange] = useState<ExpiredRange>(DEFAULT_RANGE);
  // Stable identity: `useSettledFilters` compares the filters by reference.
  const applied = useMemo(
    () => ({ businessToday, range: appliedRange }),
    [businessToday, appliedRange],
  );

  /** Returns `true` if the server request is the same, to reload it only once. */
  function applyFilters(): boolean {
    setAppliedRange(draftRange);

    return draftRange === appliedRange;
  }

  function showLongestRange() {
    setDraftRange(LONGEST_EXPIRED_RANGE);
    setAppliedRange(LONGEST_EXPIRED_RANGE);
  }

  return {
    draftRange,
    applied,
    requestFilters: getExpiredMembershipsRequestFilters(
      businessToday,
      appliedRange,
    ),
    filterSignature: String(appliedRange),
    setDraftRange,
    applyFilters,
    showLongestRange,
  };
}
