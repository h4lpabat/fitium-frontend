import { useState } from "react";

import {
  calendarDayToLocalDate,
  getBusinessCalendarDay,
  localDateToCalendarDay,
} from "@/shared/utils/calendar-day";

import type { MembershipDirectoryFilters } from "../types/membership";
import {
  ALL_PLANS,
  getCurrentMembershipsRequestFilters,
} from "../utils/membership";

type CurrentMembershipDraft = {
  date: Date;
  planId: string;
};

function isSameRequest(
  first: MembershipDirectoryFilters,
  second: MembershipDirectoryFilters,
): boolean {
  return first.status === second.status;
}

/**
 * Borrador y filtros aplicados de «Membresías vigentes». El plan y la fecha se
 * aplican juntos al pulsar «Consultar». La fecha inicial es hoy en Bogotá.
 */
export function useCurrentMembershipFilters() {
  const [businessToday] = useState(() => getBusinessCalendarDay());
  const [draft, setDraft] = useState<CurrentMembershipDraft>(() => ({
    date: calendarDayToLocalDate(businessToday) ?? new Date(),
    planId: ALL_PLANS,
  }));
  const [applied, setApplied] = useState<CurrentMembershipDraft>(draft);

  const appliedDay = localDateToCalendarDay(applied.date);
  const requestFilters = getCurrentMembershipsRequestFilters(
    appliedDay,
    businessToday,
  );

  function setDate(date: Date | undefined) {
    if (date) {
      setDraft((current) => ({ ...current, date }));
    }
  }

  function setPlanId(planId: string) {
    setDraft((current) => ({ ...current, planId }));
  }

  /**
   * Aplica el borrador. Devuelve `true` si la consulta al servidor es la
   * misma (solo cambia el filtro local), para recargarla una única vez.
   */
  function applyFilters(): boolean {
    const nextRequestFilters = getCurrentMembershipsRequestFilters(
      localDateToCalendarDay(draft.date),
      businessToday,
    );

    setApplied(draft);

    return isSameRequest(requestFilters, nextRequestFilters);
  }

  function showAllPlans() {
    setDraft((current) => ({ ...current, planId: ALL_PLANS }));
    setApplied((current) => ({ ...current, planId: ALL_PLANS }));
  }

  return {
    draft,
    applied,
    appliedDay,
    requestFilters,
    filterSignature: `${appliedDay}|${applied.planId}`,
    isPlanFiltered: applied.planId !== ALL_PLANS,
    setDate,
    setPlanId,
    applyFilters,
    showAllPlans,
  };
}
