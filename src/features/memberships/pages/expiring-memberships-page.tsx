import { ArrowLeft } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";

import { getMembershipsErrorMessage } from "../api/membership.api";
import { ExpiringMembershipsFilters } from "../components/expiring-memberships-filters";
import { ExpiringMembershipsTable } from "../components/expiring-memberships-table";
import { ExpiringMembershipsEmptyAction } from "../components/memberships-empty-actions";
import { MembershipsLoadingSkeleton } from "../components/memberships-loading-skeleton";
import { useExpiringMembershipFilters } from "../hooks/use-expiring-membership-filters";
import { useMembershipDirectoryQuery } from "../hooks/use-membership-directory-query";
import type { MembershipDirectoryFilters } from "../types/membership";
import {
  buildMembershipRows,
  filterExpiringMemberships,
  formatMembershipCalendarDay,
} from "../utils/membership";

const EXPIRING_MEMBERSHIPS_COLUMN_COUNT = 5;

/** Only memberships that are effectively ACTIVE today can expire soon. */
const EXPIRING_REQUEST_FILTERS: MembershipDirectoryFilters = {
  status: "ACTIVE",
};

/** Membresías activas que vencen dentro del rango seleccionado. */
function ExpiringMembershipsPage() {
  const query = useMembershipDirectoryQuery(EXPIRING_REQUEST_FILTERS);
  const filters = useExpiringMembershipFilters();
  const { businessToday, rangeEndDay } = filters;
  const todayLabel = formatMembershipCalendarDay(businessToday) ?? businessToday;
  const rangeEndLabel =
    formatMembershipCalendarDay(rangeEndDay) ?? rangeEndDay;

  const rows = useMemo(() => {
    if (!query.data) {
      return [];
    }

    const visibleMemberships = filterExpiringMemberships(
      query.data.memberships,
      businessToday,
      filters.appliedRange,
    );

    return buildMembershipRows(
      visibleMemberships,
      query.data.customers,
      query.data.plans,
    );
  }, [query.data, businessToday, filters.appliedRange]);

  function handleConsult() {
    filters.applyFilters();
    void query.refetch();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Membresías por vencer"
        description="Revisa las membresías activas que están cerca de su vencimiento y contacta a los clientes."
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
      <ExpiringMembershipsFilters
        range={filters.draftRange}
        appliedRange={filters.appliedRange}
        onRangeChange={filters.setDraftRange}
        onApply={handleConsult}
      />

      <QueryStateView
        query={query}
        loadingTitle="Cargando membresías"
        loading={
          <MembershipsLoadingSkeleton
            columnCount={EXPIRING_MEMBERSHIPS_COLUMN_COUNT}
          />
        }
        errorTitle="No pudimos cargar las membresías"
        getErrorMessage={getMembershipsErrorMessage}
        errorFallback="Revisa tu conexión e inténtalo de nuevo."
      >
        {(_directory, { isRefreshing }) => (
          <ExpiringMembershipsTable
            rows={rows}
            todayLabel={todayLabel}
            rangeEndLabel={rangeEndLabel}
            filterSignature={filters.filterSignature}
            isRefreshing={isRefreshing}
            emptyAction={
              <ExpiringMembershipsEmptyAction
                isLongestRange={filters.isLongestRange}
                onShowLongestRange={filters.showLongestRange}
              />
            }
          />
        )}
      </QueryStateView>
    </div>
  );
}

export { ExpiringMembershipsPage };
