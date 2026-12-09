import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import {
  EMPTY_REGISTER_PAYMENT_FORM_VALUES,
  createRegisterPaymentFormSchema,
  type RegisterPaymentFormValues,
} from "../types/register-payment-form";
import { useRegisterPaymentMutation } from "./use-register-payment-mutation";

type UseRegisterPaymentFormOptions = {
  saleId: string;
  /** Balance read from the server: the amount may not go above it. */
  pendingBalance: number;
};

/**
 * Payment form. The amount is checked when leaving the field and re-checked
 * on every change after that (`onTouched`), so the error clears as soon as it
 * is fixed. A registered payment opens the sale detail (replacing this page);
 * after success the form stays locked until it goes away.
 */
export function useRegisterPaymentForm({
  saleId,
  pendingBalance,
}: UseRegisterPaymentFormOptions) {
  const navigate = useNavigate();
  const resolver = useMemo(
    () => zodResolver(createRegisterPaymentFormSchema(pendingBalance)),
    [pendingBalance],
  );
  const form = useForm<RegisterPaymentFormValues>({
    resolver,
    defaultValues: EMPTY_REGISTER_PAYMENT_FORM_VALUES,
    mode: "onTouched",
  });
  const mutation = useRegisterPaymentMutation({
    onRegistered: (registeredPayment) => {
      navigate(`/ventas/${encodeURIComponent(registeredPayment.sale.id)}`, {
        replace: true,
      });
    },
  });
  const isSubmitting =
    mutation.isPending || mutation.isSuccess || form.formState.isSubmitting;

  const handleFormSubmit = form.handleSubmit((values) => {
    if (mutation.isPending || mutation.isSuccess || values.amount === undefined) {
      return;
    }

    mutation.mutate({ saleId, amount: values.amount, method: values.method });
  });

  return {
    control: form.control,
    methodFieldProps: form.register("method"),
    methodError: form.formState.errors.method?.message,
    serverErrorMessage: mutation.errorMessage,
    isSubmitting,
    handleFormSubmit,
  };
}
