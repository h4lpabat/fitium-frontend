import type { CashRegisterHistoryStatusFilter } from "@/features/cash-register/types/cash-register-history-status-filter";
import { cn } from "@/shared/utils/utils";

const statusFilterOptions: Array<{
  value: CashRegisterHistoryStatusFilter;
  label: string;
}> = [
  { value: "all", label: "Todas" },
  { value: "open", label: "Abiertas" },
  { value: "closed", label: "Cerradas" },
];

type CashRegisterHistoryStatusFilterTabsProps = {
  value: CashRegisterHistoryStatusFilter;
  onChange: (value: CashRegisterHistoryStatusFilter) => void;
};

function CashRegisterHistoryStatusFilterTabs({
  value,
  onChange,
}: CashRegisterHistoryStatusFilterTabsProps) {
  return (
    <div
      role="group"
      aria-label="Filtrar turnos por estado"
      className="inline-flex h-9 w-fit items-center justify-center rounded-full bg-muted/60 p-1 text-muted-foreground"
    >
      {statusFilterOptions.map((option) => {
        const isActive = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-[calc(100%-1px)] items-center justify-center rounded-full pointer-coarse:min-h-11 border border-transparent px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
              isActive
                ? "bg-secondary font-semibold text-secondary-foreground"
                : "hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export { CashRegisterHistoryStatusFilterTabs };
