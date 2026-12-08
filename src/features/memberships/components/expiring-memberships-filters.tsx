import { Search } from "lucide-react";
import type { FormEvent } from "react";

import { Button } from "@/shared/ui/atoms/button";
import { cn } from "@/shared/utils/utils";

import type { ExpiringRange } from "../types/membership";
import { EXPIRING_RANGE_OPTIONS } from "../utils/membership";

type ExpiringMembershipsFiltersProps = {
  range: ExpiringRange;
  onRangeChange: (range: ExpiringRange) => void;
  onApply: () => void;
};

/** Selector de rango de «Membresías por vencer». */
function ExpiringMembershipsFilters({
  range,
  onRangeChange,
  onApply,
}: ExpiringMembershipsFiltersProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply();
  }

  return (
    <section
      aria-labelledby="expiring-memberships-filters-title"
      className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <div className="space-y-1">
        <h2
          id="expiring-memberships-filters-title"
          className="text-base font-medium tracking-tight"
        >
          Filtros
        </h2>
        <p className="text-sm text-muted-foreground">
          Consulta las membresías activas que vencen próximamente.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">
            Mostrar vencimientos en los próximos
          </legend>
          <div className="flex flex-wrap gap-2">
            {EXPIRING_RANGE_OPTIONS.map((days) => {
              const isSelected = range === days;

              return (
                <label
                  key={days}
                  className={cn(
                    "relative flex cursor-pointer items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring",
                    isSelected
                      ? "border-primary bg-primary/5 text-foreground shadow-xs"
                      : "border-border bg-card text-muted-foreground hover:bg-muted/40",
                  )}
                >
                  <input
                    type="radio"
                    name="expiring-memberships-range"
                    value={days}
                    checked={isSelected}
                    onChange={() => onRangeChange(days)}
                    className="sr-only"
                  />
                  {days} días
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

export { ExpiringMembershipsFilters };
