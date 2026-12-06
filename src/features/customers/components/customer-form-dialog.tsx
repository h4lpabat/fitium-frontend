import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Phone, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormDialog } from "@/shared/ui/organisms/form-dialog";
import { FormField } from "@/shared/ui/molecules/form-field";
import { Input } from "@/shared/ui";
import { useResetOnOpen } from "@/shared/hooks/use-reset-on-open";
import { hasChanges } from "@/shared/utils/form/has-changes";
import { useSaveCustomerMutation } from "@/features/customers/hooks/use-save-customer-mutation";
import type { Customer } from "@/features/customers/types/customer";
import {
  CUSTOMER_FORM_COPY,
  EMPTY_CUSTOMER_FORM_VALUES,
  customerFormSchema,
  customerToFormValues,
  type CustomerFormMode,
  type CustomerFormValues,
} from "@/features/customers/types/customer-form";

import { focusCustomerListHeading } from "./customer-list-heading";

type CustomerFormDialogProps = {
  mode: CustomerFormMode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Cliente a editar (solo en modo `edit`). */
  customer?: Customer | null;
  returnFocusTo?: () => HTMLElement | null;
  /** Destino del foco si el disparador ya no existe. */
  fallbackFocus?: () => HTMLElement | null;
};

function CustomerFormDialog({
  mode,
  open,
  onOpenChange,
  customer = null,
  returnFocusTo,
  fallbackFocus = focusCustomerListHeading,
}: CustomerFormDialogProps) {
  const copy = CUSTOMER_FORM_COPY[mode];
  const formId = `customer-${mode}-form`;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: EMPTY_CUSTOMER_FORM_VALUES,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  // Al abrir, el formulario parte de los datos actuales (o vacío al crear).
  useResetOnOpen(
    open,
    customer ? customerToFormValues(customer) : EMPTY_CUSTOMER_FORM_VALUES,
    reset,
  );

  const saveMutation = useSaveCustomerMutation({
    mode,
    customer,
    onSaved: () => onOpenChange(false),
  });

  const isPending = saveMutation.isPending || isSubmitting;

  const handleFormSubmit = handleSubmit((values) => {
    if (saveMutation.isPending) {
      return;
    }
    // El servidor no se entera de una edición sin cambios (solo espacios).
    if (
      mode === "edit" &&
      customer &&
      !hasChanges(customerToFormValues(customer), values, { trim: true })
    ) {
      toast.info("Sin cambios", {
        description: "El cliente conserva los mismos datos.",
      });
      onOpenChange(false);
      return;
    }
    saveMutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={copy.title}
      description={copy.description}
      formId={formId}
      onSubmit={handleFormSubmit}
      pending={isPending}
      isDirty={isDirty}
      submitLabel={copy.submitLabel}
      submitDisabled={mode === "edit" && !customer}
      errorTitle={copy.errorTitle}
      errorMessage={saveMutation.errorMessage}
      onClosed={() => {
        reset(EMPTY_CUSTOMER_FORM_VALUES);
        saveMutation.reset();
      }}
      returnFocusTo={returnFocusTo}
      fallbackFocus={fallbackFocus}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`${formId}-firstName`}
          label="Nombre"
          icon={UserRound}
          error={errors.firstName?.message}
        >
          {(control) => (
            <Input
              {...control}
              type="text"
              placeholder="Ej. Lucía"
              readOnly={saveMutation.isPending}
              autoFocus
              {...register("firstName")}
            />
          )}
        </FormField>

        <FormField
          id={`${formId}-lastName`}
          label="Apellido"
          icon={UserRound}
          error={errors.lastName?.message}
        >
          {(control) => (
            <Input
              {...control}
              type="text"
              placeholder="Ej. Fernández"
              readOnly={saveMutation.isPending}
              {...register("lastName")}
            />
          )}
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`${formId}-email`}
          label="Correo (opcional)"
          icon={Mail}
          error={errors.email?.message}
        >
          {(control) => (
            <Input
              {...control}
              type="email"
              placeholder="cliente@correo.com"
              readOnly={saveMutation.isPending}
              {...register("email")}
            />
          )}
        </FormField>

        <FormField
          id={`${formId}-phone`}
          label="Celular (opcional)"
          icon={Phone}
          error={errors.phone?.message}
          help="10 dígitos; puedes usar espacios (ej. 300 123 4567)."
        >
          {(control) => (
            <Input
              {...control}
              type="tel"
              placeholder="Ej. 300 123 4567"
              readOnly={saveMutation.isPending}
              {...register("phone")}
            />
          )}
        </FormField>
      </div>
    </FormDialog>
  );
}

export { CustomerFormDialog };
