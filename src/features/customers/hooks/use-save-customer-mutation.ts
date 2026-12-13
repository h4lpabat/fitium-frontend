import { queryKeys } from "@/shared/api/query-keys";
import {
  createCustomer,
  editCustomer,
  getCustomerErrorMessage,
} from "@/features/customers/api/customer.api";
import type { Customer } from "@/features/customers/types/customer";
import {
  CUSTOMER_FORM_COPY,
  type CustomerFormMode,
  type CustomerFormValues,
} from "@/features/customers/types/customer-form";
import { getCustomerDisplayName } from "@/features/customers/utils/customer";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";

type UseSaveCustomerMutationOptions = {
  mode: CustomerFormMode;
  /** Cliente a editar (solo en modo `edit`). */
  customer: Customer | null;
  onSaved: (savedCustomer: Customer) => void;
};

/** Crea o edita un cliente; el error se muestra dentro del formulario. */
export function useSaveCustomerMutation({
  mode,
  customer,
  onSaved,
}: UseSaveCustomerMutationOptions) {
  const copy = CUSTOMER_FORM_COPY[mode];

  return useToastMutation({
    mutationFn: ({ firstName, lastName, email, phone }: CustomerFormValues) => {
      const payload = { firstName, lastName, email, phone };

      if (mode === "create") {
        return createCustomer(payload);
      }
      if (!customer) {
        throw new Error("No se identificó el cliente que se intenta editar.");
      }
      return editCustomer(customer.id, payload);
    },
    invalidateKeys: [queryKeys.customers.all],
    successToast: (_savedCustomer, { firstName, lastName }) =>
      copy.successToast(getCustomerDisplayName({ firstName, lastName })),
    errorDisplay: "inline",
    errorTitle: copy.errorTitle,
    errorFallback: copy.errorFallback,
    getErrorMessage: getCustomerErrorMessage,
    onSuccess: (savedCustomer) => onSaved(savedCustomer),
  });
}
