import { CalendarClock } from "lucide-react";
import { Controller, type Control } from "react-hook-form";

import { FormField } from "@/shared/ui/molecules/form-field";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";

import type {
  PlanCreateFormInput,
  PlanDurationUnit,
} from "../types/plan-create-form";

const UNIT_OPTIONS: { value: PlanDurationUnit; label: string }[] = [
  { value: "days", label: "Días" },
  { value: "months", label: "Meses" },
];

type PlanDurationFieldProps = {
  control: Control<PlanCreateFormInput>;
  idPrefix: string;
  unitError?: string;
  readOnly?: boolean;
  /** The limits depend on the unit: lets the form re-check the value. */
  onUnitChange: () => void;
};

/** Duration of a plan: how many (value) and of what (days or months). */
function PlanDurationField({
  control,
  idPrefix,
  unitError,
  readOnly,
  onUnitChange,
}: PlanDurationFieldProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <NumericField
        control={control}
        name="duration.value"
        id={`${idPrefix}-duration-value`}
        label="Duración"
        icon={CalendarClock}
        placeholder="Ej. 1"
        help="Días: de 1 a 365. Meses: de 1 a 12."
        readOnly={readOnly}
      />
      <Controller
        control={control}
        name="duration.unit"
        render={({ field }) => (
          <FormField
            id={`${idPrefix}-duration-unit`}
            label="Unidad de duración"
            error={unitError}
          >
            {(a11y) => (
              <Select
                value={field.value}
                disabled={readOnly}
                onValueChange={(unit) => {
                  field.onChange(unit);
                  onUnitChange();
                }}
              >
                <SelectTrigger
                  ref={field.ref}
                  {...a11y}
                  onBlur={field.onBlur}
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNIT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>
        )}
      />
    </div>
  );
}

export { PlanDurationField };
