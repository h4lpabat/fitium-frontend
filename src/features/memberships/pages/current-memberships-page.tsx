import { CalendarClock } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";

import { getMembershipsErrorMessage } from "../api/membership.api";
import { CurrentMembershipsFilters } from "../components/current-memberships-filters";
import { CurrentMembershipsTable } from "../components/current-memberships-table";
import { CurrentMembershipsEmptyAction } from "../components/memberships-empty-actions";
import { MembershipsLoadingSkeleton } from "../components/memberships-loading-skeleton";
import { useCurrentMembershipFilters } from "../hooks/use-current-membership-filters";
import { useMembershipDirectoryQuery } from "../hooks/use-membership-directory-query";
import {
  buildMembershipRows,
  filterCurrentMemberships,
  formatMembershipCalendarDay,
} from "../utils/membership";

const CURRENT_MEMBERSHIPS_COLUMN_COUNT = 4;

/** Membresías que cubren la fecha de consulta. */
function CurrentMembershipsPage() {
  const filters = useCurrentMembershipFilters();
  const query = useMembershipDirectoryQuery(filters.requestFilters);

  const dateLabel =
    formatMembershipCalendarDay(filters.appliedDay) ?? filters.appliedDay;

  const rows = useMemo(() => {
    if (!query.data) {
      return [];
    }

    const visibleMemberships = filterCurrentMemberships(
      query.data.memberships,
      filters.appliedDay,
      filters.applied.planId,
    );

    return buildMembershipRows(
      visibleMemberships,
      query.data.customers,
      query.data.plans,
    );
  }, [query.data, filters.appliedDay, filters.applied.planId]);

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
          <Button asChild variant="outline">
            <Link to="/membresias/por-vencer">
              <CalendarClock aria-hidden="true" />
              Ver membresías por vencer
            </Link>
          </Button>
        }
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
        {(directory, { isRefreshing }) => (
          <div className="space-y-6">
            <CurrentMembershipsFilters
              date={filters.draft.date}
              onDateChange={filters.setDate}
              planId={filters.draft.planId}
              onPlanChange={filters.setPlanId}
              plans={directory.plans}
              onApply={handleConsult}
            />

            <CurrentMembershipsTable
              rows={rows}
              dateLabel={dateLabel}
              filterSignature={filters.filterSignature}
              isRefreshing={isRefreshing}
              emptyAction={
                <CurrentMembershipsEmptyAction
                  isPlanFiltered={filters.isPlanFiltered}
                  onShowAllPlans={filters.showAllPlans}
                />
              }
            />
          </div>
        )}
      </QueryStateView>
    </div>
  );
}

export { CurrentMembershipsPage };
