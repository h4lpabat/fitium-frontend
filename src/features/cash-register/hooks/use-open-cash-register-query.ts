import { useQuery } from "@tanstack/react-query";

import { getOpenCashRegister } from "@/features/cash-register/api/cash-register.api";
import { queryKeys } from "@/shared/api/query-keys";

type UseOpenCashRegisterQueryOptions = {
  /** `false` while the open register is not needed (no request is sent). */
  enabled?: boolean;
};

/**
 * Open cash register (`["cash-registers", "open"]`, same as
 * `OPEN_CASH_REGISTER_QUERY_KEY`). `data` is `null` when no register is open.
 */
export function useOpenCashRegisterQuery({
  enabled = true,
}: UseOpenCashRegisterQueryOptions = {}) {
  return useQuery({
    queryKey: queryKeys.cashRegisters.open(),
    queryFn: getOpenCashRegister,
    enabled,
    retry: false,
  });
}
