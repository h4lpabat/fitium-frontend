import { useQueryClient } from "@tanstack/react-query";

import {
  getCashRegisterErrorMessage,
  openCashRegister,
} from "@/features/cash-register/api/cash-register.api";
import type { CashRegister } from "@/features/cash-register/types/cash-register.type";
import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";

type UseOpenCashRegisterMutationOptions = {
  onOpened: (openedRegister: CashRegister) => void;
};

/**
 * Opens a cash register with the given initial amount. On success the new
 * register becomes the cached open register; errors stay inline in the form.
 */
export function useOpenCashRegisterMutation({
  onOpened,
}: UseOpenCashRegisterMutationOptions) {
  const queryClient = useQueryClient();

  return useToastMutation({
    mutationFn: openCashRegister,
    invalidateKeys: [queryKeys.cashRegisters.all],
    successToast: {
      title: "Caja abierta",
      description: "El turno se inició correctamente.",
    },
    errorDisplay: "inline",
    errorTitle: "No se pudo abrir la caja",
    errorFallback: "No se pudo abrir la caja. Inténtalo de nuevo.",
    getErrorMessage: getCashRegisterErrorMessage,
    onSuccess: (openedRegister) => {
      queryClient.setQueryData(queryKeys.cashRegisters.open(), openedRegister);
      onOpened(openedRegister);
    },
  });
}
