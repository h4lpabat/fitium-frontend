import { zodResolver } from "@hookform/resolvers/zod";
import { CircleDollarSign } from "lucide-react";
import { useForm } from "react-hook-form";

import { FormDialog } from "@/shared/ui/organisms/form-dialog";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { ValuePreview } from "@/shared/ui/atoms/value-preview";
import { useResetOnOpen } from "@/shared/hooks/use-reset-on-open";
import type { FocusTarget } from "@/shared/hooks/use-restore-focus";
import { formatCurrency } from "@/shared/utils/format";

import { useCreatePlanMutation } from "../hooks/use-create-plan-mutation";
import {
  EMPTY_PLAN_CREATE_VALUES,
  MIN_PLAN_PRICE,
  planCreateSchema,
  type PlanCreateFormInput,
  type PlanCreateFormValues,
} from "../types/plan-create-form";
import { PlanDurationField } from "./plan-duration-field";
import { PlanNameField } from "./plan-name-field";

const PLAN_CREATE_FORM_ID = "plan-create-form";

type PlanCreateDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where the focus goes if the trigger no longer exists (empty state). */
  fallbackFocus?: FocusTarget;
};

/** Form to add a new membership plan to the catalog. */
function PlanCreateDialog({
  open,
  onOpenChange,
  fallbackFocus,
}: PlanCreateDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    trigger,
    getFieldState,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PlanCreateFormInput, unknown, PlanCreateFormValues>({
    resolver: zodResolver(planCreateSchema),
    defaultValues: EMPTY_PLAN_CREATE_VALUES,
    mode: "onTouched",
  });

  useResetOnOpen(open, EMPTY_PLAN_CREATE_VALUES, reset);

  const mutation = useCreatePlanMutation({
    onCreated: () => onOpenChange(false),
    onNameConflict: (message) =>
      setError("name", { type: "conflict", message }, { shouldFocus: true }),
  });

  const isPending = mutation.isPending || isSubmitting;

  const handleUnitChange = () => {
    const { isTouched, invalid } = getFieldState("duration.value");
    if (isTouched || invalid) {
      void trigger("duration.value");
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Nuevo plan"
      description="Define el nombre, el precio y cuánto dura el plan."
      formId={PLAN_CREATE_FORM_ID}
      onSubmit={handleSubmit((values) => mutation.submit(values))}
      pending={isPending}
      isDirty={isDirty}
      submitLabel="Crear plan"
      pendingLabel={mutation.isVerifying ? "Comprobando…" : "Creando plan…"}
      errorTitle="No pudimos crear el plan"
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset(EMPTY_PLAN_CREATE_VALUES);
        mutation.reset();
      }}
      fallbackFocus={fallbackFocus}
    >
      <PlanNameField
        id={`${PLAN_CREATE_FORM_ID}-name`}
        error={errors.name?.message}
        readOnly={isPending}
        registration={register("name")}
      />

      <NumericField
        control={control}
        name="price"
        id={`${PLAN_CREATE_FORM_ID}-price`}
        label="Precio del plan"
        icon={CircleDollarSign}
        placeholder="Ej. 50.000"
        readOnly={isPending}
        renderPreview={(value) => (
          <ValuePreview
            value={
              value !== undefined && value >= MIN_PLAN_PRICE
                ? formatCurrency(value)
                : null
            }
            emptyText="Escribe el precio para ver cómo se interpretará."
          />
        )}
      />

      <PlanDurationField
        control={control}
        idPrefix={PLAN_CREATE_FORM_ID}
        unitError={errors.duration?.unit?.message}
        readOnly={isPending}
        onUnitChange={handleUnitChange}
      />
    </FormDialog>
  );
}

export { PlanCreateDialog };
