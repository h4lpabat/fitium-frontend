import { useState } from "react";

import type { ExpiringRange } from "../types/membership";

const DEFAULT_RANGE: ExpiringRange = 7;

/** Borrador y rango aplicado de «Membresías por vencer». */
export function useExpiringMembershipFilters() {
  const [draftRange, setDraftRange] =
    useState<ExpiringRange>(DEFAULT_RANGE);
  const [appliedRange, setAppliedRange] =
    useState<ExpiringRange>(DEFAULT_RANGE);

  function applyFilters() {
    setAppliedRange(draftRange);
  }

  return {
    draftRange,
    appliedRange,
    filterSignature: String(appliedRange),
    setDraftRange,
    applyFilters,
  };
}
