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
  return first.status === second.status && first.activeOn === second.activeOn;
}

/** Identifies the shown day and plan; the table goes back to page 1 when it changes. */
export function getCurrentMembershipFilterSignature(
  day: string,
  planId: string,
): string {
  return `${day}|${planId}`;
}

function toBusinessDayDate(businessDay: string): Date {
  return calendarDayToLocalDate(businessDay) ?? new Date();
}

/**
 * Borrador y filtros aplicados de «Membresías vigentes». El plan y la fecha se
 * aplican juntos al pulsar «Consultar». La fecha inicial es hoy en Bogotá y,
 * mientras el usuario no elija otra, sigue a «hoy» aunque pase la medianoche.
 */
export function useCurrentMembershipFilters() {
  const [businessToday, setBusinessToday] = useState(() =>
    getBusinessCalendarDay(),
  );
  const [hasPickedDate, setHasPickedDate] = useState(false);
  const [draft, setDraft] = useState<CurrentMembershipDraft>(() => ({
    date: toBusinessDayDate(businessToday),
    planId: ALL_PLANS,
  }));
  const [applied, setApplied] = useState<CurrentMembershipDraft>(draft);

  const appliedDay = localDateToCalendarDay(applied.date);
  const requestFilters = getCurrentMembershipsRequestFilters(appliedDay);

  const activeFilterCount = [
    appliedDay !== businessToday,
    applied.planId !== ALL_PLANS,
  ].filter(Boolean).length;

  function setDate(date: Date | undefined) {
    if (date) {
      setHasPickedDate(true);
      setDraft((current) => ({ ...current, date }));
    }
  }

  function setPlanId(planId: string) {
    setDraft((current) => ({ ...current, planId }));
  }

  /**
   * Aplica el borrador con el «hoy» de Bogotá del momento. Devuelve `true` si
   * la consulta al servidor es la misma, para recargarla una única vez.
   */
  function applyFilters(): boolean {
    const currentBusinessToday = getBusinessCalendarDay();
    const nextApplied = hasPickedDate
      ? draft
      : { ...draft, date: toBusinessDayDate(currentBusinessToday) };
    const nextRequestFilters = getCurrentMembershipsRequestFilters(
      localDateToCalendarDay(nextApplied.date),
    );

    setBusinessToday(currentBusinessToday);
    setDraft(nextApplied);
    setApplied(nextApplied);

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
    activeFilterCount,
    /** Applied (not shown) filters: scopes the retry of the query in flight. */
    filterSignature: getCurrentMembershipFilterSignature(
      appliedDay,
      applied.planId,
    ),
    setDate,
    setPlanId,
    applyFilters,
    showAllPlans,
  };
}
