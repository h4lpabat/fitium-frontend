import { ArrowLeft } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import {
  addCalendarDays,
  localDateToCalendarDay,
} from "@/shared/utils/calendar-day";

import { getMembershipsErrorMessage } from "../api/membership.api";
import { ExpiringMembershipsFilters } from "../components/expiring-memberships-filters";
import { ExpiringMembershipsTable } from "../components/expiring-memberships-table";
import { useExpiringMembershipFilters } from "../hooks/use-expiring-membership-filters";
import { useMembershipDirectoryQuery } from "../hooks/use-membership-directory-query";
import {
  buildMembershipRows,
  filterExpiringMemberships,
  formatMembershipCalendarDay,
} from "../utils/membership";

/** Membresías activas que vencen dentro del rango seleccionado. */
function ExpiringMembershipsPage() {
  const query = useMembershipDirectoryQuery({});
  const filters = useExpiringMembershipFilters();
  const [todayDay] = useState(() => localDateToCalendarDay(new Date()));
  const rangeEndDay =
    addCalendarDays(todayDay, filters.appliedRange) ?? todayDay;
  const todayLabel = formatMembershipCalendarDay(todayDay) ?? todayDay;
  const rangeEndLabel =
    formatMembershipCalendarDay(rangeEndDay) ?? rangeEndDay;

  const rows = useMemo(() => {
    if (!query.data) {
      return [];
    }

    const visible = filterExpiringMemberships(
      query.data.memberships,
      todayDay,
      filters.appliedRange,
    );

    return buildMembershipRows(
      visible,
      query.data.customers,
      query.data.plans,
    );
  }, [query.data, todayDay, filters.appliedRange]);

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

      <QueryStateView
        query={query}
        loadingTitle="Cargando membresías"
        loadingDescription="Estamos reuniendo las membresías, los clientes y los planes."
        errorTitle="No pudimos cargar las membresías"
        getErrorMessage={getMembershipsErrorMessage}
        errorFallback="Revisa tu conexión e inténtalo de nuevo."
      >
        {(_data, { isRefreshing }) => (
          <div className="space-y-6">
            <ExpiringMembershipsFilters
              range={filters.draftRange}
              onRangeChange={filters.setDraftRange}
              onApply={handleConsult}
            />

            <ExpiringMembershipsTable
              rows={rows}
              todayLabel={todayLabel}
              rangeEndLabel={rangeEndLabel}
              filterSignature={filters.filterSignature}
              isRefreshing={isRefreshing}
            />
          </div>
        )}
      </QueryStateView>
    </div>
  );
}

export { ExpiringMembershipsPage };
