import { zodResolver } from "@hookform/resolvers/zod";
import { Tag } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormDialog } from "@/shared/ui/organisms/form-dialog";
import { FormField } from "@/shared/ui/molecules/form-field";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { Input } from "@/shared/ui";
import { useResetOnOpen } from "@/shared/hooks/use-reset-on-open";
import { hasChanges } from "@/shared/utils/form/has-changes";

import { useEditPlanMutation } from "../hooks/use-edit-plan-mutation";
import type { MembershipPlan } from "../types/membership-plan";
import {
  EMPTY_PLAN_EDIT_VALUES,
  planEditSchema,
  type PlanEditFormValues,
} from "./plan-edit-form-schema";
import { focusPlanListHeading } from "./plan-list-heading";

const PLAN_EDIT_FORM_ID = "plan-edit-form";

type PlanEditDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Plan a editar. */
  plan: MembershipPlan | null;
  returnFocusTo?: () => HTMLElement | null;
};

function PlanEditDialog({
  open,
  onOpenChange,
  plan,
  returnFocusTo,
}: PlanEditDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PlanEditFormValues>({
    resolver: zodResolver(planEditSchema),
    defaultValues: EMPTY_PLAN_EDIT_VALUES,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  // Al abrir, el formulario parte del nombre y el precio actuales.
  useResetOnOpen(
    open,
    plan ? { name: plan.name, price: plan.price } : EMPTY_PLAN_EDIT_VALUES,
    reset,
  );

  const mutation = useEditPlanMutation({
    plan,
    onSuccess: () => onOpenChange(false),
  });

  const isPending = mutation.isPending || isSubmitting;

  const handleFormSubmit = handleSubmit((values) => {
    if (mutation.isPending) {
      return;
    }
    // El servidor no se entera de una edición sin cambios (ni de espacios).
    if (
      plan &&
      !hasChanges({ name: plan.name, price: plan.price }, values, {
        trim: true,
      })
    ) {
      toast.info("Sin cambios", {
        description: "El plan conserva el mismo nombre y precio.",
      });
      onOpenChange(false);
      return;
    }
    mutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Editar plan"
      description="Cambia el nombre o el precio de este plan."
      formId={PLAN_EDIT_FORM_ID}
      onSubmit={handleFormSubmit}
      pending={isPending}
      isDirty={isDirty}
      submitLabel="Guardar cambios"
      submitDisabled={!plan}
      errorTitle="No pudimos editar el plan"
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset(EMPTY_PLAN_EDIT_VALUES);
        mutation.reset();
      }}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusPlanListHeading}
    >
      <FormField
        id="plan-edit-name"
        label="Nombre del plan"
        icon={Tag}
        error={errors.name?.message}
      >
        {(fieldControl) => (
          <Input
            {...fieldControl}
            type="text"
            placeholder="Ej. Mensual, Anual…"
            readOnly={mutation.isPending}
            autoFocus
            {...register("name")}
          />
        )}
      </FormField>

      <NumericField
        control={control}
        name="price"
        id="plan-edit-price"
        label="Precio del plan"
        icon={Tag}
        readOnly={mutation.isPending}
      />
    </FormDialog>
  );
}

export { PlanEditDialog };
