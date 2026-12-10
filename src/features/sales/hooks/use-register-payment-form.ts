import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { useAuthStore } from "@/features/auth";

import {
  EMPTY_REGISTER_PAYMENT_FORM_VALUES,
  createRegisterPaymentFormSchema,
  type RegisterPaymentFormValues,
} from "../types/register-payment-form";
import { useRegisterPaymentMutation } from "./use-register-payment-mutation";
import type {
  NewPaymentAttempt,
  UncertainPaymentReconciliation,
} from "./use-uncertain-payment-reconciliation";

/** Shown once the re-read proved the uncertain payment was not saved. */
export const PAYMENT_NOT_REGISTERED_MESSAGE =
  "El abono no aparece en los pagos de la venta. Puedes intentarlo de nuevo.";

const PAYMENT_CHECKING_MESSAGE =
  "No sabemos todavía si el abono se registró. Estamos revisando los pagos de la venta antes de dejarte intentarlo de nuevo.";

const PAYMENT_CHECK_FAILED_MESSAGE =
  "No pudimos comprobar si el abono se registró. Revisa tu conexión y comprueba de nuevo antes de volver a intentarlo.";

type UseRegisterPaymentFormOptions = {
  saleId: string;
  /** Balance read from the server: the amount may not go above it. */
  pendingBalance: number;
  /** Payments of the sale as last read: the snapshot of an attempt. */
  knownPaymentIds: readonly string[];
  reconciliation: UncertainPaymentReconciliation;
};

function getReconciliationMessage(
  status: UncertainPaymentReconciliation["status"],
): string | null {
  switch (status) {
    case "checking":
      return PAYMENT_CHECKING_MESSAGE;
    case "check-failed":
      return PAYMENT_CHECK_FAILED_MESSAGE;
    case "not-registered":
      return PAYMENT_NOT_REGISTERED_MESSAGE;
    case "idle":
    case "sending":
      return null;
  }
}

/**
 * Payment form. The amount is checked when leaving the field and re-checked
 * on every change after that (`onTouched`). A registered payment opens the
 * sale detail (replacing this page); after success, and while an uncertain
 * result is being checked, the form stays locked.
 */
export function useRegisterPaymentForm({
  saleId,
  pendingBalance,
  knownPaymentIds,
  reconciliation,
}: UseRegisterPaymentFormOptions) {
  const navigate = useNavigate();
  const currentUserId = useAuthStore((state) => state.user?.id ?? null);
  const resolver = useMemo(
    () => zodResolver(createRegisterPaymentFormSchema(pendingBalance)),
    [pendingBalance],
  );
  const form = useForm<RegisterPaymentFormValues>({
    resolver,
    defaultValues: EMPTY_REGISTER_PAYMENT_FORM_VALUES,
    mode: "onTouched",
  });
  const mutation = useRegisterPaymentMutation({ saleId });
  const { forgetNotRegistered } = reconciliation;

  useEffect(() => {
    // Editing the amount or method starts a new payment: the old «does not
    // appear» notice no longer applies.
    return form.subscribe({
      name: ["amount", "method"],
      formState: { values: true },
      callback: () => forgetNotRegistered(),
    });
  }, [form, forgetNotRegistered]);
  const isLocked =
    mutation.isPending || mutation.isSuccess || reconciliation.isSubmitLocked;
  const isSubmitting = isLocked || form.formState.isSubmitting;

  const handleFormSubmit = form.handleSubmit((values) => {
    if (isLocked || values.amount === undefined) {
      return;
    }

    const paymentAttempt: NewPaymentAttempt = {
      knownPaymentIds,
      amount: values.amount,
      method: values.method,
      userId: currentUserId,
    };
    reconciliation.startAttempt(paymentAttempt);
    mutation.mutate(
      { saleId, amount: values.amount, method: values.method },
      {
        // Only while this screen is open: never move a user who left.
        onSuccess: (registeredPayment) => {
          navigate(`/ventas/${encodeURIComponent(registeredPayment.sale.id)}`, {
            replace: true,
          });
        },
      },
    );
  });

  return {
    control: form.control,
    methodFieldProps: form.register("method"),
    methodError: form.formState.errors.method?.message,
    serverErrorMessage:
      getReconciliationMessage(reconciliation.status) ?? mutation.errorMessage,
    canCheckAgain: reconciliation.status === "check-failed",
    isReconciling:
      reconciliation.status === "checking" ||
      reconciliation.status === "check-failed",
    isSubmitting,
    handleFormSubmit,
  };
}
