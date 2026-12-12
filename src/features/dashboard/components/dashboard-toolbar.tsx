import { CalendarRange } from "lucide-react";

import type { DashboardGranularity, DashboardPreset, DashboardRangeFilters } from "../types/dashboard";
import { DASHBOARD_PRESETS, formatDashboardPeriod } from "../utils/dashboard-period";
import { SegmentedRadioGroup } from "./segmented-radio-group";

const GRANULARITY_OPTIONS = [
  { value: "day", label: "Día" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
] as const satisfies ReadonlyArray<{ value: DashboardGranularity; label: string }>;

type DashboardToolbarProps = {
  preset: DashboardPreset;
  onPresetChange: (preset: DashboardPreset) => void;
  granularity: DashboardGranularity;
  onGranularityChange: (granularity: DashboardGranularity) => void;
  range: DashboardRangeFilters;
};

/** Dashboard filters: period of every widget and grouping of the time series. */
function DashboardToolbar({
  preset,
  onPresetChange,
  granularity,
  onGranularityChange,
  range,
}: DashboardToolbarProps) {
  return (
    <section aria-label="Filtros del dashboard" className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <SegmentedRadioGroup
          legend="Periodo"
          name="dashboard-period"
          options={DASHBOARD_PRESETS}
          value={preset}
          onValueChange={onPresetChange}
        />
        <SegmentedRadioGroup
          legend="Agrupar gráficas por"
          name="dashboard-granularity"
          options={GRANULARITY_OPTIONS}
          value={granularity}
          onValueChange={onGranularityChange}
        />
      </div>

      <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <CalendarRange className="size-4" aria-hidden="true" />
        <span>
          Del <span className="font-medium text-foreground">{formatDashboardPeriod(range)}</span>
        </span>
      </p>
    </section>
  );
}

export { DashboardToolbar };
