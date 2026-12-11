import { useQuery } from "@tanstack/react-query";

import { getCashRegisterShift } from "@/features/cash-register/api/cash-register.api";
import { queryKeys } from "@/shared/api/query-keys";

/**
 * Summary and movements of a shift (`["cash-registers", "shift", id]`). Under
 * the `["cash-registers"]` prefix, so a sale, payment or cancellation
 * refreshes it. One query, so the panel has a single loading/error state.
 */
export function useCashRegisterShiftQuery(cashRegisterId: string) {
  return useQuery({
    queryKey: queryKeys.cashRegisters.shift(cashRegisterId),
    queryFn: ({ signal }) => getCashRegisterShift(cashRegisterId, signal),
    enabled: cashRegisterId.trim().length > 0,
    retry: false,
  });
}
