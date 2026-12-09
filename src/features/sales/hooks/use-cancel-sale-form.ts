import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { getCancelSaleLaterSaleId } from "../api/cancel-sale.api";
import {
  EMPTY_CANCEL_SALE_FORM_VALUES,
  cancelSaleFormSchema,
  normalizeCancelSaleReason,
  type CancelSaleFormValues,
} from "../types/cancel-sale-form";
import { useCancelSaleMutation } from "./use-cancel-sale-mutation";

const cancelSaleFormResolver = zodResolver(cancelSaleFormSchema);

/**
 * Reason form of the cancel page. The reason is checked when leaving the
 * field and re-checked on every change after that (`onTouched`), so the
 * error clears as soon as it is fixed. A cancelled sale opens its detail.
 */
export function useCancelSaleForm(saleId: string) {
  const navigate = useNavigate();
  const form = useForm<CancelSaleFormValues>({
    resolver: cancelSaleFormResolver,
    defaultValues: EMPTY_CANCEL_SALE_FORM_VALUES,
    mode: "onTouched",
  });
  const mutation = useCancelSaleMutation({
    onCancelled: (cancelledSale) => {
      navigate(`/ventas/${encodeURIComponent(cancelledSale.id)}`, {
        replace: true,
      });
    },
  });
  const isSubmitting = mutation.isPending || form.formState.isSubmitting;

  const handleFormSubmit = form.handleSubmit((values) => {
    if (mutation.isPending) {
      return;
    }

    mutation.mutate({
      saleId,
      reason: normalizeCancelSaleReason(values.reason),
    });
  });

  return {
    reasonFieldProps: form.register("reason"),
    reasonError: form.formState.errors.reason?.message,
    serverErrorMessage: mutation.errorMessage,
    /** Sale to cancel first when the backend refused for a later membership. */
    laterSaleId: mutation.error ? getCancelSaleLaterSaleId(mutation.error) : null,
    isSubmitting,
    handleFormSubmit,
  };
}
