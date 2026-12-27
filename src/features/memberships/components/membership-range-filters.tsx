import { Search } from "lucide-react";

import { Button } from "@/shared/ui/atoms/button";
import { FilterPanel } from "@/shared/ui/organisms/filter-panel";
import { cn } from "@/shared/utils/utils";

type MembershipRangeFiltersProps<TRange extends number> = {
  /** Prefix of the element ids and the radio group name. */
  idPrefix: string;
  description: string;
  legend: string;
  options: readonly TRange[];
  /** Start of the closed summary: "Últimos" or "Próximos". */
  summaryPrefix: string;
  defaultRange: TRange;
  appliedRange: TRange;
  range: TRange;
  onRangeChange: (range: TRange) => void;
  onApply: () => void;
};

function formatRangeLabel(days: number): string {
  return days === 365 ? "1 año" : `${days} días`;
}

/** Range selector (in days) shared by the expiring and expired pages. */
function MembershipRangeFilters<TRange extends number>({
  idPrefix,
  description,
  legend,
  options,
  summaryPrefix,
  defaultRange,
  appliedRange,
  range,
  onRangeChange,
  onApply,
}: MembershipRangeFiltersProps<TRange>) {
  return (
    <FilterPanel
      titleId={`${idPrefix}-filters-title`}
      description={description}
      summary={`${summaryPrefix} ${formatRangeLabel(appliedRange)}`}
      activeCount={appliedRange === defaultRange ? 0 : 1}
      onSubmit={onApply}
      contentClassName="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{legend}</legend>
        <div className="flex flex-wrap gap-2">
          {options.map((days) => {
            const isSelected = range === days;

            return (
              <label
                key={days}
                className={cn(
                  "relative flex cursor-pointer items-center pointer-coarse:min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring",
                  isSelected
                    ? "border-primary bg-primary/5 text-foreground shadow-xs"
                    : "border-border bg-card text-muted-foreground hover:bg-muted/40",
                )}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-range`}
                  value={days}
                  checked={isSelected}
                  onChange={() => onRangeChange(days)}
                  className="sr-only"
                />
                {formatRangeLabel(days)}
              </label>
            );
          })}
        </div>
      </fieldset>

      <Button type="submit" className="w-full sm:w-auto">
        <Search aria-hidden="true" />
        Consultar
      </Button>
    </FilterPanel>
  );
}

export { MembershipRangeFilters };
