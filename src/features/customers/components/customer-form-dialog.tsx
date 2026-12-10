import { zodResolver } from "@hookform/resolvers/zod";
import type { FormEvent } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormDialog } from "@/shared/ui/organisms/form-dialog";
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

import { CustomerFormFields } from "./customer-form-fields";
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
  /** Receives the customer returned by the server after saving. */
  onSaved?: (savedCustomer: Customer) => void;
};

function CustomerFormDialog({
  mode,
  open,
  onOpenChange,
  customer = null,
  returnFocusTo,
  fallbackFocus = focusCustomerListHeading,
  onSaved,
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
    onSaved: (savedCustomer) => {
      onSaved?.(savedCustomer);
      onOpenChange(false);
    },
  });

  const isPending = saveMutation.isPending || isSubmitting;

  const submitValues = handleSubmit((values) => {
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

  // The dialog may open inside another screen's form (e.g. charging a sale):
  // its submit event bubbles through the portal and must not submit that one.
  function handleFormSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.stopPropagation();
    void submitValues(submitEvent);
  }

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
      <CustomerFormFields
        formId={formId}
        register={register}
        errors={errors}
        isReadOnly={saveMutation.isPending}
      />
    </FormDialog>
  );
}

export { CustomerFormDialog };
