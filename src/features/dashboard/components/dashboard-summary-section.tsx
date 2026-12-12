import type { UseQueryResult } from "@tanstack/react-query";

import { QueryStateView } from "@/shared/ui/organisms/query-state-view";

import { getDashboardErrorMessage } from "../api/dashboard-error";
import type { DashboardSummary } from "../types/dashboard";
import { DashboardKpis } from "./dashboard-kpis";
import { DashboardKpisSkeleton } from "./dashboard-skeletons";
import { OfflineStaleNotice } from "./offline-stale-notice";

/** Where Retry moves focus once the KPIs replace the error. */
const KPIS_REGION_ID = "dashboard-kpis";

/** Headline KPIs with their own loading/error states. */
function DashboardSummarySection({ summaryQuery }: { summaryQuery: UseQueryResult<DashboardSummary> }) {
  return (
    <QueryStateView
      query={summaryQuery}
      loadingTitle="Cargando indicadores"
      errorTitle="No pudimos cargar los indicadores"
      errorFallback="No se pudo cargar el resumen del periodo. Inténtalo de nuevo."
      getErrorMessage={getDashboardErrorMessage}
      focusTarget={KPIS_REGION_ID}
      compact
      announceError={false}
      loading={
        <div aria-busy="true">
          <span className="sr-only">Cargando indicadores…</span>
          <DashboardKpisSkeleton />
        </div>
      }
    >
      {(summary, { isPlaceholderData }) => (
        <div>
          <OfflineStaleNotice
            query={summaryQuery}
            isPlaceholderData={isPlaceholderData}
            focusTarget={KPIS_REGION_ID}
          />
          <DashboardKpis
            id={KPIS_REGION_ID}
            summary={summary}
            isPlaceholderData={isPlaceholderData}
          />
        </div>
      )}
    </QueryStateView>
  );
}

export { DashboardSummarySection };
