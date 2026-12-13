import { useQuery } from "@tanstack/react-query";

import {
  getCashRegisterCloseDetail,
  getCashRegisterErrorMessage,
} from "@/features/cash-register/api/cash-register.api";
import { queryKeys } from "@/shared/api/query-keys";

const LOAD_ERROR_FALLBACK = "Revisa tu conexión e inténtalo de nuevo.";

/**
 * Register being closed with its up-to-date cash totals (from the summary);
 * idle while there is no id.
 */
export function useCloseCashRegisterDetailQuery(cashRegisterId: string) {
  return useQuery({
    queryKey: queryKeys.cashRegisters.detail(cashRegisterId),
    queryFn: () => getCashRegisterCloseDetail(cashRegisterId),
    enabled: cashRegisterId.length > 0,
    retry: false,
  });
}

/** Human message for a failed detail lookup. */
export function getCloseCashRegisterLoadErrorMessage(error: unknown) {
  return getCashRegisterErrorMessage(error, LOAD_ERROR_FALLBACK);
}
