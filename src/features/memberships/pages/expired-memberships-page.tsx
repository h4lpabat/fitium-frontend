import { ArrowLeft } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { addCalendarDays } from "@/shared/utils/calendar-day";

import { getMembershipsErrorMessage } from "../api/membership.api";
import { ExpiredMembershipsFilters } from "../components/expired-memberships-filters";
import { ExpiredMembershipsTable } from "../components/expired-memberships-table";
import { ExpiredMembershipsEmptyAction } from "../components/memberships-empty-actions";
import { MembershipsLoadingSkeleton } from "../components/memberships-loading-skeleton";
import {
  LONGEST_EXPIRED_RANGE,
  useExpiredMembershipFilters,
} from "../hooks/use-expired-membership-filters";
import { useMembershipDirectoryQuery } from "../hooks/use-membership-directory-query";
import { useSettledFilters } from "../hooks/use-settled-filters";
import type { ExpiredMembershipListRow } from "../types/membership";
import {
  buildMembershipRows,
  filterExpiredMemberships,
  formatMembershipCalendarDay,
  getDaysSinceExpiration,
} from "../utils/membership";

const EXPIRED_MEMBERSHIPS_COLUMN_COUNT = 5;

/** Customers whose membership is over and who have not renewed. */
function ExpiredMembershipsPage() {
  const filters = useExpiredMembershipFilters();
  const query = useMembershipDirectoryQuery(filters.requestFilters);

  // The table follows the filters of the rows on screen, not the ones still
  // loading.
  const { businessToday, range } = useSettledFilters(filters.applied, query);
  const rangeStartDay = addCalendarDays(businessToday, -range) ?? businessToday;
  const rangeStartLabel =
    formatMembershipCalendarDay(rangeStartDay) ?? rangeStartDay;

  const rows = useMemo((): ExpiredMembershipListRow[] => {
    if (!query.data) {
      return [];
    }

    return buildMembershipRows(
      filterExpiredMemberships(query.data.memberships, businessToday, range),
      query.data.customers,
      query.data.plans,
    ).map((row) => ({
      ...row,
      daysSinceExpiration: getDaysSinceExpiration(row.endDate, businessToday),
    }));
  }, [query.data, businessToday, range]);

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
        title="Membresías vencidas"
        description="Busca a un cliente cuando llegue al gimnasio y ofrécele renovar si su plan ya venció."
        action={
          <Button asChild variant="outline">
            <Link to="/membresias/vigentes">
              <ArrowLeft aria-hidden="true" />
              Volver a vigentes
            </Link>
          </Button>
        }
      />

      {/* Outside the query states: after an error the user can still query
          another range. */}
      <ExpiredMembershipsFilters
        range={filters.draftRange}
        appliedRange={filters.applied.range}
        onRangeChange={filters.setDraftRange}
        onApply={handleConsult}
      />

      <QueryStateView
        query={query}
        loadingTitle="Cargando membresías"
        loading={
          <MembershipsLoadingSkeleton
            columnCount={EXPIRED_MEMBERSHIPS_COLUMN_COUNT}
          />
        }
        errorTitle="No pudimos cargar las membresías"
        getErrorMessage={getMembershipsErrorMessage}
        errorFallback="Revisa tu conexión e inténtalo de nuevo."
        retryScope={filters.filterSignature}
      >
        {(_directory, { isRefreshing }) => (
          <ExpiredMembershipsTable
            rows={rows}
            rangeStartLabel={rangeStartLabel}
            filterSignature={String(range)}
            isRefreshing={isRefreshing}
            emptyAction={
              <ExpiredMembershipsEmptyAction
                isLongestRange={range === LONGEST_EXPIRED_RANGE}
                isRefreshing={isRefreshing}
                onShowLongestRange={filters.showLongestRange}
              />
            }
          />
        )}
      </QueryStateView>
    </div>
  );
}

export { ExpiredMembershipsPage };
