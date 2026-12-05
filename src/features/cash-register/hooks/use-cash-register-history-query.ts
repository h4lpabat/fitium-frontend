import { useQuery } from "@tanstack/react-query";

// TODO(migration): import from "@/features/cash-register/api/cash-register.api" when
// the history tests and the shared open-register query mock the feature path.
import { getCashRegisters } from "@/api/cash-register.api";
import { queryKeys } from "@/shared/api/query-keys";

/** Every cash register shift (`queryKeys.cashRegisters.history()`), newest first. */
export function useCashRegisterHistoryQuery() {
  return useQuery({
    queryKey: queryKeys.cashRegisters.history(),
    queryFn: getCashRegisters,
    retry: false,
  });
}
