import { Search } from "lucide-react";
import { useMemo } from "react";

import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import { Button } from "@/shared/ui/atoms/button";
import { Label } from "@/shared/ui/atoms/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/molecules/select";
import { DatePicker } from "@/shared/ui/organisms/date-picker";
import { FilterPanel } from "@/shared/ui/organisms/filter-panel";
import { formatDisplayName } from "@/shared/utils/display-text";

import { ALL_PLANS, comparePlanNames } from "../utils/membership";

type CurrentMembershipsFiltersProps = {
  date: Date;
  onDateChange: (date: Date | undefined) => void;
  planId: string;
  onPlanChange: (planId: string) => void;
  plans: MembershipPlan[];
  /** The applied filters, in one line. */
  summary: string;
  activeCount: number;
  onApply: () => void;
};

/** Fecha de consulta y plan de «Membresías vigentes». */
function CurrentMembershipsFilters({
  date,
  onDateChange,
  planId,
  onPlanChange,
  plans,
  summary,
  activeCount,
  onApply,
}: CurrentMembershipsFiltersProps) {
  const planOptions = useMemo(
    () => [...plans].sort(comparePlanNames),
    [plans],
  );

  return (
    <FilterPanel
      titleId="current-memberships-filters-title"
      description="Consulta las membresías que estaban vigentes en una fecha."
      summary={summary}
      activeCount={activeCount}
      onSubmit={onApply}
      contentClassName="grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      <div className="space-y-2">
        <Label
          id="current-memberships-date-label"
          htmlFor="current-memberships-date"
        >
          Fecha de consulta
        </Label>
        <DatePicker
          id="current-memberships-date"
          aria-labelledby="current-memberships-date-label"
          value={date}
          onChange={onDateChange}
          className="w-full"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="current-memberships-plan">Plan</Label>
        <Select value={planId} onValueChange={onPlanChange}>
          <SelectTrigger
            id="current-memberships-plan"
            className="w-full"
            aria-label="Filtrar por plan"
          >
            <SelectValue placeholder="Todos los planes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_PLANS}>Todos los planes</SelectItem>
            {planOptions.map((plan) => (
              <SelectItem key={plan.id} value={plan.id}>
                {formatDisplayName(plan.name)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-end">
        <Button type="submit" className="w-full">
          <Search aria-hidden="true" />
          Consultar
        </Button>
      </div>
    </FilterPanel>
  );
}

export { CurrentMembershipsFilters };
