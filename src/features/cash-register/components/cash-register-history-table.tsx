import { useMemo } from "react";

import { ListDataTable } from "@/components/data-table/list-data-table";
import {
  cashRegisterColumns,
  cashRegisterFeatures,
  type CashRegisterTableMeta,
} from "@/features/cash-register/components/cash-register.columns";
import { CashRegisterHistoryStatusFilterTabs } from "@/features/cash-register/components/cash-register-history-status-filter-tabs";
import type { CashRegisterHistoryRow } from "@/features/cash-register/types/cash-register.type";
import type { CashRegisterHistoryStatusFilter } from "@/features/cash-register/types/cash-register-history-status-filter";
import { getCashRegisterSearchValue } from "@/features/cash-register/utils/cash-register";
import { useListTable } from "@/shared/hooks/use-list-table";

function getEmptyState(statusFilter: CashRegisterHistoryStatusFilter) {
  if (statusFilter === "open") {
    return {
      title: "No hay cajas abiertas",
      description: "No hay turnos abiertos que coincidan con el filtro.",
    };
  }

  if (statusFilter === "closed") {
    return {
      title: "No hay cajas cerradas",
      description: "No hay turnos cerrados que coincidan con el filtro.",
    };
  }

  return {
    title: "Sin resultados",
    description: "No hay turnos que coincidan con la búsqueda.",
  };
}

type CashRegisterHistoryTableProps = {
  rows: CashRegisterHistoryRow[];
  statusFilter: CashRegisterHistoryStatusFilter;
  onStatusFilterChange: (value: CashRegisterHistoryStatusFilter) => void;
  onSelectRegister: (register: CashRegisterHistoryRow) => void;
};

function CashRegisterHistoryTable({
  rows,
  statusFilter,
  onStatusFilterChange,
  onSelectRegister,
}: CashRegisterHistoryTableProps) {
  const tableMeta = useMemo<CashRegisterTableMeta>(
    () => ({ onSelectRegister }),
    [onSelectRegister],
  );

  const list = useListTable({
    features: cashRegisterFeatures,
    columns: cashRegisterColumns,
    data: rows,
    getRowId: (row) => row.id,
    getSearchText: getCashRegisterSearchValue,
    meta: tableMeta,
    filterKey: statusFilter,
  });

  return (
    <ListDataTable
      list={list}
      title="Turnos de caja"
      description="Consulta los montos iniciales, cierres y diferencias de cada turno."
      search={{ label: "Buscar turnos", placeholder: "Buscar turnos…" }}
      actions={
        <CashRegisterHistoryStatusFilterTabs
          value={statusFilter}
          onChange={onStatusFilterChange}
        />
      }
      empty={getEmptyState(statusFilter)}
    />
  );
}

export { CashRegisterHistoryTable };
