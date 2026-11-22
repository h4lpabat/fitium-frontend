import { useQuery } from "@tanstack/react-query";

import { getOpenCashRegister } from "@/api/cash-register.api";
import { queryKeys } from "@/api/query-keys";

/**
 * Caja abierta (`["cash-registers", "open"]`, igual que
 * `OPEN_CASH_REGISTER_QUERY_KEY`). `data` es `null` si no hay caja abierta.
 */
export function useOpenCashRegisterQuery() {
  return useQuery({
    queryKey: queryKeys.cashRegisters.open(),
    queryFn: getOpenCashRegister,
    retry: false,
  });
}
