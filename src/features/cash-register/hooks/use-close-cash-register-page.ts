import { zodResolver } from "@hookform/resolvers/zod";
import { useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useParams } from "react-router-dom";

import {
  closeCashRegisterSchema,
  getAmountDifference,
  readStoredAmount,
  toValidCountedAmount,
  type CloseCashRegisterFormValues,
} from "@/features/cash-register/types/close-cash-register-form";

import { useCloseCashRegisterConfirmation } from "./use-close-cash-register-confirmation";
import { useCloseCashRegisterDetailQuery } from "./use-close-cash-register-detail-query";

/** State of the close cash-register page: detail, count form, confirmation and focus. */
export function useCloseCashRegisterPage() {
  const { id } = useParams<{ id: string }>();
  const cashRegisterId = id?.trim() ?? "";

  const query = useCloseCashRegisterDetailQuery(cashRegisterId);
  const cashRegister = query.data;

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<CloseCashRegisterFormValues>({
    resolver: zodResolver(closeCashRegisterSchema),
    defaultValues: {
      countedAmount: undefined,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const confirmation = useCloseCashRegisterConfirmation(cashRegisterId);
  const { closeMutation, pendingCountedAmount } = confirmation;

  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const initialAmount = readStoredAmount(cashRegister?.initialAmount);
  const expectedAmount = readStoredAmount(cashRegister?.expectedAmount);

  const countedAmount = toValidCountedAmount(
    useWatch({ control, name: "countedAmount" }),
  );
  const closedAmount = closeMutation.variables ?? countedAmount;

  // Sales made on other devices while counting change the expected amount:
  // read it again so the confirmation shows the up-to-date difference.
  const handleCloseFormSubmit = handleSubmit(async (values) => {
    const refreshed = await query.refetch();
    // Failed read, register gone or closed by someone else: the page shows
    // that state instead, so there is nothing to confirm.
    const isStillOpen =
      refreshed.data?.status === "OPEN" && !refreshed.data.closedAt;
    if (refreshed.isError || !isStillOpen) {
      return;
    }
    confirmation.requestClose(values.countedAmount);
  });

  function restoreFocusAfterDialog() {
    // After a successful close the form no longer exists: focus goes to the
    // success state title instead of falling back to <body>.
    const successTitle = successRef.current?.querySelector<HTMLElement>("h2");

    if (successTitle) {
      successTitle.setAttribute("tabindex", "-1");
      successTitle.focus();
      return;
    }

    submitButtonRef.current?.focus();
  }

  return {
    query,
    control,
    isSubmitting,
    isClosing: confirmation.isClosing,
    isClosed: closeMutation.isSuccess,
    closeErrorMessage: closeMutation.errorMessage,
    handleCloseFormSubmit,
    amounts: {
      initialAmount,
      expectedAmount,
      cashMovement: readStoredAmount(cashRegister?.cashMovement),
      countedAmount,
      difference: getAmountDifference(countedAmount, expectedAmount),
    },
    closedAmount,
    // What the server stored at closing wins over the local estimate.
    closedDifference:
      typeof closeMutation.data?.difference === "number"
        ? closeMutation.data.difference
        : getAmountDifference(closedAmount, expectedAmount),
    confirmation: {
      isOpen: confirmation.isConfirmOpen,
      pendingCountedAmount,
      pendingDifference: getAmountDifference(
        pendingCountedAmount,
        expectedAmount,
      ),
      onConfirm: confirmation.confirmClose,
      onOpenChange: confirmation.handleConfirmOpenChange,
    },
    submitButtonRef,
    successRef,
    restoreFocusAfterDialog,
  };
}
