import { useState } from "react";

import {
  addCalendarDays,
  getBusinessCalendarDay,
} from "@/shared/utils/calendar-day";

import type { ExpiringRange } from "../types/membership";

const DEFAULT_RANGE: ExpiringRange = 7;
const LONGEST_RANGE: ExpiringRange = 30;

/**
 * Borrador y rango aplicado de «Membresías por vencer». El rango empieza hoy
 * en Bogotá (no en la zona horaria del equipo).
 */
export function useExpiringMembershipFilters() {
  const [businessToday] = useState(() => getBusinessCalendarDay());
  const [draftRange, setDraftRange] =
    useState<ExpiringRange>(DEFAULT_RANGE);
  const [appliedRange, setAppliedRange] =
    useState<ExpiringRange>(DEFAULT_RANGE);

  function applyFilters() {
    setAppliedRange(draftRange);
  }

  function showLongestRange() {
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
