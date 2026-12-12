import { useMemo, useState } from "react";

import { useBusinessToday } from "@/shared/hooks/use-business-today";

import type { DashboardGranularity, DashboardPreset } from "../types/dashboard";
import { getDashboardPresetRange } from "../utils/dashboard-period";

const DEFAULT_PRESET: DashboardPreset = "30d";
const DEFAULT_GRANULARITY: DashboardGranularity = "day";

/**
 * Dashboard filters. The range always ends on today's Bogota day and follows
 * it after midnight, so a dashboard left open overnight includes the new
 * day's activity. Granularity only affects the time series.
 */
export function useDashboardFilters() {
  const [preset, setPreset] = useState<DashboardPreset>(DEFAULT_PRESET);
  const [granularity, setGranularity] = useState<DashboardGranularity>(DEFAULT_GRANULARITY);
  const businessToday = useBusinessToday();

  const range = useMemo(
    () => getDashboardPresetRange(preset, businessToday),
    [preset, businessToday],
  );

  return { preset, setPreset, granularity, setGranularity, range };
}
