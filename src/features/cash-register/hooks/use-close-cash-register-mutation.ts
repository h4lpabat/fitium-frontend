import { useQueryClient } from "@tanstack/react-query";

// TODO(migration): import from the feature api path once every test mocks it
import {
  closeCashRegister,
  getCashRegisterErrorMessage,
} from "@/api/cash-register.api";
import { queryKeys } from "@/api/query-keys";
import { useToastMutation } from "@/hooks/use-toast-mutation";
import { formatCurrency } from "@/lib/format";

type UseCloseCashRegisterMutationOptions = {
  cashRegisterId: string;
  /** Called after the close request ends, whether it succeeded or failed. */
  onCloseAttemptFinished: () => void;
};

/** Closes the shift with the counted amount; the error is shown inline. */
export function useCloseCashRegisterMutation({
  cashRegisterId,
  onCloseAttemptFinished,
}: UseCloseCashRegisterMutationOptions) {
  const queryClient = useQueryClient();

  return useToastMutation({
    mutationFn: (countedAmount: number) =>
      closeCashRegister(cashRegisterId, countedAmount),
    invalidateKeys: [queryKeys.cashRegisters.all],
    successToast: (_closedCashRegister, countedAmount) => ({
      title: "Caja cerrada",
      description: `El turno se cerró con ${formatCurrency(
        countedAmount,
      )} en efectivo.`,
    }),
    errorDisplay: "inline",
    errorTitle: "No se pudo cerrar la caja",
    errorFallback: "No se pudo cerrar la caja. Inténtalo de nuevo.",
    getErrorMessage: getCashRegisterErrorMessage,
    onSuccess: () => {
      onCloseAttemptFinished();
      queryClient.setQueryData(queryKeys.cashRegisters.open(), null);
    },
    onError: () => {
      onCloseAttemptFinished();
      // If someone else already closed the register (or the close was saved
      // without confirmation), the refetch shows it instead of allowing a retry.
      void queryClient.invalidateQueries({
        queryKey: queryKeys.cashRegisters.detail(cashRegisterId),
      });
    },
  });
}
