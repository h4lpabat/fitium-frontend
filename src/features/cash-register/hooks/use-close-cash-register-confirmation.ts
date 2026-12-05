import { useState } from "react";

import { useCloseCashRegisterMutation } from "./use-close-cash-register-mutation";

/**
 * Confirmation step before closing: closing is irreversible, so it is always
 * confirmed, whether the count matches or not.
 */
export function useCloseCashRegisterConfirmation(cashRegisterId: string) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingCountedAmount, setPendingCountedAmount] = useState<
    number | null
  >(null);

  const closeMutation = useCloseCashRegisterMutation({
    cashRegisterId,
    onCloseAttemptFinished: () => setIsConfirmOpen(false),
  });
  const isClosing = closeMutation.isPending;

  function requestClose(countedAmount: number) {
    if (isClosing) {
      return;
    }

    setPendingCountedAmount(countedAmount);
    setIsConfirmOpen(true);
  }

  function confirmClose() {
    if (pendingCountedAmount === null || isClosing) {
      return;
    }

    // The dialog stays open (and locked) until the request finishes.
    closeMutation.mutate(pendingCountedAmount);
  }

  function handleConfirmOpenChange(isOpen: boolean) {
    if (!isOpen && isClosing) {
      return;
    }

    setIsConfirmOpen(isOpen);
  }

  return {
    closeMutation,
    isClosing,
    isConfirmOpen,
    pendingCountedAmount,
    requestClose,
    confirmClose,
    handleConfirmOpenChange,
  };
}
