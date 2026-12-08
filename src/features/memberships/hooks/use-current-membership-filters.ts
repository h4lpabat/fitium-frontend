import { useMemo, useState } from "react";

import { localDateToCalendarDay } from "@/shared/utils/calendar-day";

import { ALL_PLANS } from "../utils/membership";

type CurrentMembershipDraft = {
  date: Date;
  planId: string;
};

/**
 * Borrador y filtros aplicados de «Membresías vigentes». El plan y la fecha se
 * aplican juntos al pulsar «Consultar».
 */
export function useCurrentMembershipFilters() {
  const [draft, setDraft] = useState<CurrentMembershipDraft>(() => ({
    date: new Date(),
    planId: ALL_PLANS,
  }));
  const [applied, setApplied] = useState<CurrentMembershipDraft>(draft);

  const appliedDay = useMemo(
    () => localDateToCalendarDay(applied.date),
    [applied.date],
  );
  const filterSignature = `${appliedDay}|${applied.planId}`;

  function setDate(date: Date | undefined) {
    if (date) {
      setDraft((current) => ({ ...current, date }));
    }
  }

  function setPlanId(planId: string) {
    setDraft((current) => ({ ...current, planId }));
  }

  function applyFilters() {
    setApplied(draft);
  }

  return {
    draft,
    applied,
    appliedDay,
    filterSignature,
    setDate,
    setPlanId,
    applyFilters,
  };
}
