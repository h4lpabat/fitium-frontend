import { cn } from "@/shared/utils/utils";

type CountFilterOption<TValue extends string> = {
  value: TValue;
  label: string;
  count: number;
};

type CountFilterGroupProps<TValue extends string> = {
  /** Accessible name of the group. */
  label: string;
  /** Three to five options in one line; five take two lines on phones (3 + 2). */
  options: readonly CountFilterOption<TValue>[];
  value: TValue;
  onValueChange: (value: TValue) => void;
};

const countFormatter = new Intl.NumberFormat("es-CO");

/** Strip of figures that also filter: each one shows its count and is a button. */
function CountFilterGroup<TValue extends string>({
  label,
  options,
  value,
  onValueChange,
}: CountFilterGroupProps<TValue>) {
  const isTwoLinesOnPhones = options.length === 5;

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "grid auto-cols-fr grid-flow-col divide-x divide-border/60 overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]",
        isTwoLinesOnPhones && "max-sm:grid-flow-row max-sm:grid-cols-6",
      )}
    >
      {options.map((option, optionIndex) => {
        const isSelected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onValueChange(option.value)}
            className={cn(
              "flex min-h-11 min-w-0 flex-wrap content-center items-baseline justify-center gap-x-1.5 border-b-2 border-transparent px-1 py-2.5 lg:min-h-10 lg:py-1.5 text-xs text-muted-foreground transition-colors outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:text-sm",
              isTwoLinesOnPhones &&
                (optionIndex < 3 ? "max-sm:col-span-2" : "max-sm:col-span-3"),
              isSelected && "border-b-primary bg-muted/40 font-medium text-foreground",
            )}
          >
            {option.label}{" "}
            <span className="text-sm font-semibold text-foreground tabular-nums sm:text-base">
              {countFormatter.format(option.count)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export { CountFilterGroup, type CountFilterGroupProps, type CountFilterOption };
