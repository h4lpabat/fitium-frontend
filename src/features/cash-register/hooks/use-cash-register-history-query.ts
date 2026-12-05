import { useQuery } from "@tanstack/react-query";

import { getCashRegisters } from "@/features/cash-register/api/cash-register.api";
import { queryKeys } from "@/shared/api/query-keys";

/** Every cash register shift (`queryKeys.cashRegisters.history()`), newest first. */
export function useCashRegisterHistoryQuery() {
  return useQuery({
    queryKey: queryKeys.cashRegisters.history(),
    queryFn: getCashRegisters,
    retry: false,
  });
}
