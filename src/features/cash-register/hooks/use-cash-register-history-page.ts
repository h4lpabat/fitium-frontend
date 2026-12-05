import { useCallback, useMemo, useState } from "react";

import type {
  CashRegisterHistoryItem,
  CashRegisterHistoryRow,
  CashRegisterStatus,
} from "@/features/cash-register/types/cash-register.type";
import type { CashRegisterHistoryStatusFilter } from "@/features/cash-register/types/cash-register-history-status-filter";
import { parseCashRegisterDate } from "@/features/cash-register/utils/cash-register";

import { useCashRegisterHistoryQuery } from "./use-cash-register-history-query";
import { useOpenCashRegisterQuery } from "./use-open-cash-register-query";

/** Uses the open-register lookup when the API omits `status`; unknown until it loads. */
function resolveHistoryRows(
  registers: CashRegisterHistoryItem[],
  isOpenRegisterKnown: boolean,
  openRegisterId: string | null,
): CashRegisterHistoryRow[] {
  return registers.map((register) => {
    let fallbackStatus: CashRegisterStatus | undefined;

    if (isOpenRegisterKnown) {
      fallbackStatus = register.id === openRegisterId ? "OPEN" : "CLOSED";
    }

    return { ...register, resolvedStatus: register.status ?? fallbackStatus };
  });
}

function findLastClosedAt(rows: CashRegisterHistoryRow[]) {
  let latestClosedAt: Date | null = null;

  for (const row of rows) {
    if (row.resolvedStatus !== "CLOSED") {
      continue;
    }

    const closedAt = parseCashRegisterDate(row.closedAt);

    if (
      closedAt &&
      (!latestClosedAt || closedAt.getTime() > latestClosedAt.getTime())
    ) {
      latestClosedAt = closedAt;
    }
  }

  return latestClosedAt;
}

/** State of the cash-register history page: queries, totals, status filter and detail. */
export function useCashRegisterHistoryPage() {
  const [statusFilter, setStatusFilter] =
    useState<CashRegisterHistoryStatusFilter>("all");
  const [selectedRegister, setSelectedRegister] =
    useState<CashRegisterHistoryRow | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const historyQuery = useCashRegisterHistoryQuery();
  const { data: openRegister, isSuccess: isOpenRegisterKnown } =
    useOpenCashRegisterQuery();
  const openRegisterId = openRegister?.id ?? null;

  const rows = useMemo(
    () =>
      resolveHistoryRows(
        historyQuery.data ?? [],
        isOpenRegisterKnown,
        openRegisterId,
      ),
    [historyQuery.data, isOpenRegisterKnown, openRegisterId],
  );

  const openCount = rows.filter((row) => row.resolvedStatus === "OPEN").length;
  const closedCount = rows.filter(
    (row) => row.resolvedStatus === "CLOSED",
  ).length;
  const lastClosedAt = useMemo(() => findLastClosedAt(rows), [rows]);

  const filteredRows = useMemo(() => {
    if (statusFilter === "all") {
      return rows;
    }

    const targetStatus: CashRegisterStatus =
      statusFilter === "open" ? "OPEN" : "CLOSED";

    return rows.filter((row) => row.resolvedStatus === targetStatus);
  }, [rows, statusFilter]);

  const handleSelectRegister = useCallback(
    (register: CashRegisterHistoryRow) => {
      setSelectedRegister(register);
      setIsDetailOpen(true);
    },
    [],
  );
  const handleCloseDetail = useCallback(() => setIsDetailOpen(false), []);

  return {
    historyQuery,
    rows,
    filteredRows,
    openCount,
    closedCount,
    lastClosedAt,
    statusFilter,
    setStatusFilter,
    selectedRegister,
    isDetailOpen,
    handleSelectRegister,
    handleCloseDetail,
  };
}
