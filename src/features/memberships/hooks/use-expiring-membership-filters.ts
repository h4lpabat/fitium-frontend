import { useState } from "react";

import {
  addCalendarDays,
  getBusinessCalendarDay,
} from "@/shared/utils/calendar-day";

import type { ExpiringRange } from "../types/membership";
import { DEFAULT_EXPIRING_RANGE } from "../utils/membership";

const LONGEST_RANGE: ExpiringRange = 30;

/**
 * Borrador y rango aplicado de «Membresías por vencer». El rango empieza hoy
 * en Bogotá (no en la zona horaria del equipo).
 */
export function useExpiringMembershipFilters() {
  const [businessToday, setBusinessToday] = useState(() =>
    getBusinessCalendarDay(),
  );
  const [draftRange, setDraftRange] =
    useState<ExpiringRange>(DEFAULT_EXPIRING_RANGE);
  const [appliedRange, setAppliedRange] =
    useState<ExpiringRange>(DEFAULT_EXPIRING_RANGE);

  // The page may stay open past midnight: each query starts at today's date.
  function applyFilters() {
    setBusinessToday(getBusinessCalendarDay());
    setAppliedRange(draftRange);
  }

  function showLongestRange() {
    setBusinessToday(getBusinessCalendarDay());
    setDraftRange(LONGEST_RANGE);
    setAppliedRange(LONGEST_RANGE);
  }

  return {
    businessToday,
    rangeEndDay: addCalendarDays(businessToday, appliedRange) ?? businessToday,
    draftRange,
    appliedRange,
    filterSignature: String(appliedRange),
    isLongestRange: appliedRange === LONGEST_RANGE,
    setDraftRange,
    applyFilters,
    showLongestRange,
  };
}
