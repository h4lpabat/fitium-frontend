import { useQuery } from "@tanstack/react-query";

// TODO(migration): import from "@/features/cash-register/api/cash-register.api" when
// queries.test.tsx, cash-register-close/history tests and the status page test mock it.
import { getOpenCashRegister } from "@/api/cash-register.api";
import { queryKeys } from "@/shared/api/query-keys";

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
