import { cn } from "@/shared/utils/utils";

type SegmentedRadioOption<TValue extends string> = { value: TValue; label: string };

type SegmentedRadioGroupProps<TValue extends string> = {
  legend: string;
  name: string;
  options: ReadonlyArray<SegmentedRadioOption<TValue>>;
  value: TValue;
  onValueChange: (value: TValue) => void;
};

/** Single-choice filter as native radios (arrow keys, 44 px targets, visible focus). */
function SegmentedRadioGroup<TValue extends string>({
  legend,
  name,
  options,
  value,
  onValueChange,
}: SegmentedRadioGroupProps<TValue>) {
  return (
    <fieldset className="flex flex-wrap items-center gap-2 max-md:w-full">
      <legend className="float-left mr-1 text-sm text-muted-foreground">{legend}</legend>
      <div className="inline-flex rounded-xl bg-muted p-1 max-md:w-full">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "relative inline-flex min-h-11 cursor-pointer items-center rounded-lg max-md:flex-1 max-md:justify-center px-3 text-sm font-medium text-muted-foreground transition-colors",
              "has-[:checked]:bg-card has-[:checked]:text-foreground has-[:checked]:shadow-sm",
              "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onValueChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export { SegmentedRadioGroup };
