import { CalendarRange, ChevronDown } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/shared/ui/atoms/button";
import { cn } from "@/shared/utils/utils";

import type { DashboardGranularity, DashboardPreset, DashboardRangeFilters } from "../types/dashboard";
import { DASHBOARD_PRESETS, formatDashboardPeriod, GRANULARITY_NOUN } from "../utils/dashboard-period";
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

/**
 * Dashboard filters: period of every widget and grouping of the time series.
 * On phones they are closed behind a line with the current choice.
 */
function DashboardToolbar({
  preset,
  onPresetChange,
  granularity,
  onGranularityChange,
  range,
}: DashboardToolbarProps) {
  const optionsId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const presetLabel = DASHBOARD_PRESETS.find((option) => option.value === preset)?.label;

  return (
    <section aria-label="Filtros del dashboard" className="flex flex-wrap items-center justify-between gap-4">
      <Button
        type="button"
        variant="outline"
        className="h-auto min-h-11 w-full justify-between text-left whitespace-normal md:hidden"
        aria-expanded={isOpen}
        aria-controls={optionsId}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
      >
        Últimos {presetLabel} · Por {GRANULARITY_NOUN[granularity]}
        <ChevronDown
          aria-hidden="true"
          className={cn("transition-transform", isOpen && "rotate-180")}
        />
      </Button>

      <div
        id={optionsId}
        className={cn("flex flex-wrap items-center gap-4 max-md:w-full", !isOpen && "max-md:hidden")}
      >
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
