import { CalendarClock, CalendarX } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { localDateToCalendarDay } from "@/shared/utils/calendar-day";

import { getMembershipsErrorMessage } from "../api/membership.api";
import { CurrentMembershipsFilters } from "../components/current-memberships-filters";
import { CurrentMembershipsTable } from "../components/current-memberships-table";
import { CurrentMembershipsEmptyAction } from "../components/memberships-empty-actions";
import { MembershipsLoadingSkeleton } from "../components/memberships-loading-skeleton";
import {
  getCurrentMembershipFilterSignature,
  useCurrentMembershipFilters,
} from "../hooks/use-current-membership-filters";
import { useLastKnownValue } from "../hooks/use-last-known-value";
import { useMembershipDirectoryQuery } from "../hooks/use-membership-directory-query";
import { useSettledFilters } from "../hooks/use-settled-filters";
import { getCurrentMembershipFilterSummary } from "../utils/current-membership-filter-summary";
import {
  ALL_PLANS,
  buildMembershipRows,
  filterCurrentMemberships,
  formatMembershipCalendarDay,
} from "../utils/membership";

const CURRENT_MEMBERSHIPS_COLUMN_COUNT = 4;

/** Stable empty list while the plans are not loaded (loading or error). */
const NO_PLANS: MembershipPlan[] = [];

/** Membresías que cubren la fecha de consulta. */
function CurrentMembershipsPage() {
  const filters = useCurrentMembershipFilters();
  const query = useMembershipDirectoryQuery(filters.requestFilters);

  const plans = useLastKnownValue(query.data?.plans) ?? NO_PLANS;

  // Table controls follow the filters of the rows on screen, not the ones
  // still loading.
  const shownFilters = useSettledFilters(filters.applied, query);
  const shownDay = localDateToCalendarDay(shownFilters.date);
  const dateLabel = formatMembershipCalendarDay(shownDay) ?? shownDay;
  const shownFilterSignature = getCurrentMembershipFilterSignature(
    shownDay,
    shownFilters.planId,
  );
  const isShownPlanFiltered = shownFilters.planId !== ALL_PLANS;

  const rows = useMemo(() => {
    if (!query.data) {
      return [];
    }

    const visibleMemberships = filterCurrentMemberships(
      query.data.memberships,
      shownDay,
      shownFilters.planId,
    );

    return buildMembershipRows(
      visibleMemberships,
      query.data.customers,
      query.data.plans,
    );
  }, [query.data, shownDay, shownFilters.planId]);

  function handleConsult() {
    const isSameRequest = filters.applyFilters();

    // A new server filter changes the query key, which fetches by itself.
    if (isSameRequest) {
      void query.refetch();
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Membresías vigentes"
        description="Consulta qué clientes tenían una membresía activa en la fecha seleccionada."
        action={
          <>
            <Button asChild variant="outline">
              <Link to="/membresias/por-vencer">
                <CalendarClock aria-hidden="true" />
                Ver membresías por vencer
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/membresias/vencidas">
                <CalendarX aria-hidden="true" />
                Ver membresías vencidas
              </Link>
            </Button>
          </>
        }
      />

      {/* Outside the query states: after an error the user can still query
          another date or plan. */}
      <CurrentMembershipsFilters
        date={filters.draft.date}
        onDateChange={filters.setDate}
        planId={filters.draft.planId}
        onPlanChange={filters.setPlanId}
        plans={plans}
        summary={getCurrentMembershipFilterSummary(filters.applied, plans)}
        activeCount={filters.activeFilterCount}
        onApply={handleConsult}
      />

      <QueryStateView
        query={query}
        loadingTitle="Cargando membresías"
        loading={
          <MembershipsLoadingSkeleton
            columnCount={CURRENT_MEMBERSHIPS_COLUMN_COUNT}
          />
        }
        errorTitle="No pudimos cargar las membresías"
        getErrorMessage={getMembershipsErrorMessage}
        errorFallback="Revisa tu conexión e inténtalo de nuevo."
        retryScope={filters.filterSignature}
      >
        {(_directory, { isRefreshing }) => (
          <CurrentMembershipsTable
            rows={rows}
            dateLabel={dateLabel}
            filterSignature={shownFilterSignature}
            isRefreshing={isRefreshing}
            emptyAction={
              <CurrentMembershipsEmptyAction
                isPlanFiltered={isShownPlanFiltered}
                onShowAllPlans={filters.showAllPlans}
              />
            }
          />
        )}
      </QueryStateView>
    </div>
  );
}

export { CurrentMembershipsPage };
