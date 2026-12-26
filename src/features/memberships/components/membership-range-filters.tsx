import { Search } from "lucide-react";
import type { FormEvent } from "react";

import { Button } from "@/shared/ui/atoms/button";
import { cn } from "@/shared/utils/utils";

type MembershipRangeFiltersProps<TRange extends number> = {
  /** Prefix of the element ids and the radio group name. */
  idPrefix: string;
  description: string;
  legend: string;
  options: readonly TRange[];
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
  range,
  onRangeChange,
  onApply,
}: MembershipRangeFiltersProps<TRange>) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply();
  }

  return (
    <section
      aria-labelledby={`${idPrefix}-filters-title`}
      className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <div className="space-y-1">
        <h2
          id={`${idPrefix}-filters-title`}
          className="text-base font-medium tracking-tight"
        >
          Filtros
        </h2>
        <p className="text-sm text-muted-foreground">
          {description}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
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
      </form>
    </section>
  );
}

export { MembershipRangeFilters };
