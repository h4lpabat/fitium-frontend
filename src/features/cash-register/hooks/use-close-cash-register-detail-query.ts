import { useQuery } from "@tanstack/react-query";

// TODO(migration): import from the feature api path once every test mocks it
import {
  getByIdCashRegister,
  getCashRegisterErrorMessage,
} from "@/api/cash-register.api";
import { queryKeys } from "@/api/query-keys";

const LOAD_ERROR_FALLBACK = "Revisa tu conexión e inténtalo de nuevo.";

/** Detail of the cash register being closed; idle while there is no id. */
export function useCloseCashRegisterDetailQuery(cashRegisterId: string) {
  return useQuery({
    queryKey: queryKeys.cashRegisters.detail(cashRegisterId),
    queryFn: () => getByIdCashRegister(cashRegisterId),
    enabled: cashRegisterId.length > 0,
    retry: false,
  });
}

/** Human message for a failed detail lookup. */
export function getCloseCashRegisterLoadErrorMessage(error: unknown) {
  return getCashRegisterErrorMessage(error, LOAD_ERROR_FALLBACK);
}
