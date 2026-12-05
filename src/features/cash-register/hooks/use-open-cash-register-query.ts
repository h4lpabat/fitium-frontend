import { useQuery } from "@tanstack/react-query";

// TODO(migration): import from "@/features/cash-register/api/cash-register.api" when
// queries.test.tsx, cash-register-close/history tests and the status page test mock it.
import { getOpenCashRegister } from "@/api/cash-register.api";
import { queryKeys } from "@/shared/api/query-keys";

/**
 * Open cash register (`["cash-registers", "open"]`, same as
 * `OPEN_CASH_REGISTER_QUERY_KEY`). `data` is `null` when no register is open.
 */
export function useOpenCashRegisterQuery() {
  return useQuery({
    queryKey: queryKeys.cashRegisters.open(),
    queryFn: getOpenCashRegister,
    retry: false,
  });
}
