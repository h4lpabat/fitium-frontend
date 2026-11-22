import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, History, Lock, Unlock, Wallet } from "lucide-react";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { getCashRegisters } from "@/api/cash-register.api";
import { queryKeys } from "@/api/query-keys";
import {
  cashRegisterColumns,
  cashRegisterFeatures,
  type CashRegisterTableMeta,
} from "@/columns/cash-register.colums";
import {
  CashRegisterAmount,
  CashRegisterDifference,
  CashRegisterStatusBadge,
} from "@/components/cash-register-values";
import { ListDataTable } from "@/components/data-table/list-data-table";
import { DetailDialog } from "@/components/dialogs/detail-dialog";
import { PageHeader } from "@/components/page-header";
import { QueryStateView } from "@/components/query-state-view";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/state-view";
import { Button } from "@/components/ui";
import { useOpenCashRegisterQuery } from "@/hooks/queries/use-open-cash-register-query";
import { useListTable } from "@/hooks/use-list-table";
import {
  getCashRegisterDifference,
  getCashRegisterSearchValue,
  parseCashRegisterDate,
} from "@/lib/cash-register";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  CashRegisterHistoryRow,
  CashRegisterStatus,
} from "@/types/cash-register.type";

type StatusFilter = "all" | "open" | "closed";

const statusFilterOptions: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "Todas" },
  { value: "open", label: "Abiertas" },
  { value: "closed", label: "Cerradas" },
];

function StatusFilterTabs({
  value,
  onChange,
}: {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Filtrar turnos por estado"
      className="inline-flex h-9 w-fit items-center justify-center rounded-full bg-muted/60 p-1 text-muted-foreground"
    >
      {statusFilterOptions.map((option) => {
        const isActive = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-[calc(100%-1px)] items-center justify-center rounded-full border border-transparent px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function getEmptyState(statusFilter: StatusFilter) {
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

function RegisterDetailDialog({
  register,
  open,
  onClose,
}: {
  register: CashRegisterHistoryRow | null;
  open: boolean;
  onClose: () => void;
}) {
  const difference = register ? getCashRegisterDifference(register) : null;
  const openedAt = parseCashRegisterDate(register?.openedAt);
  const closedAt = parseCashRegisterDate(register?.closedAt);

  return (
    <DetailDialog
      open={open}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title="Detalle del turno"
      description="Consulta los montos y las fechas registradas para esta caja."
      summary={
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/30 p-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Estado del turno
            </p>
            <CashRegisterStatusBadge status={register?.resolvedStatus} />
          </div>

          <div className="space-y-1 text-right">
            <p className="text-xs font-medium text-muted-foreground">
              Diferencia
            </p>
            <CashRegisterDifference
              difference={difference}
              emptyLabel="No disponible"
            />
          </div>
        </div>
      }
      items={[
        {
          label: "Monto inicial",
          value: <CashRegisterAmount amount={register?.initialAmount} />,
        },
        {
          label: "Monto esperado",
          value: <CashRegisterAmount amount={register?.expectedAmount} />,
        },
        {
          label: "Monto contado",
          value: <CashRegisterAmount amount={register?.countedAmount} />,
        },
        {
          label: "Apertura",
          value: openedAt ? formatDateTime(openedAt) : "No disponible",
        },
        {
          label: "Cierre",
          value: closedAt ? formatDateTime(closedAt) : "No disponible",
        },
      ]}
    />
  );
}

function CashRegisterHistoryTable({
  rows,
  statusFilter,
  onStatusFilterChange,
  onSelectRegister,
}: {
  rows: CashRegisterHistoryRow[];
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  onSelectRegister: (register: CashRegisterHistoryRow) => void;
}) {
  const meta = useMemo<CashRegisterTableMeta>(
    () => ({ onSelectRegister }),
    [onSelectRegister],
  );

  const list = useListTable({
    features: cashRegisterFeatures,
    columns: cashRegisterColumns,
    data: rows,
    getRowId: (row) => row.id,
    getSearchText: getCashRegisterSearchValue,
    meta,
    filterKey: statusFilter,
  });

  return (
    <ListDataTable
      list={list}
      title="Turnos de caja"
      description="Consulta los montos iniciales, cierres y diferencias de cada turno."
      search={{ label: "Buscar turnos", placeholder: "Buscar turnos…" }}
      actions={
        <StatusFilterTabs
          value={statusFilter}
          onChange={onStatusFilterChange}
        />
      }
      empty={getEmptyState(statusFilter)}
    />
  );
}

function CashRegisterHistory() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selected, setSelected] = useState<CashRegisterHistoryRow | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const historyQuery = useQuery({
    queryKey: queryKeys.cashRegisters.history(),
    queryFn: getCashRegisters,
    retry: false,
  });
  const { data, isSuccess } = historyQuery;

  const { data: openRegister, isSuccess: isOpenQuerySuccess } =
    useOpenCashRegisterQuery();

  const openRegisterId = openRegister?.id ?? null;

  const rows = useMemo<CashRegisterHistoryRow[]>(() => {
    const registers = data ?? [];

    return registers.map((register) => {
      const fallbackStatus = isOpenQuerySuccess
        ? register.id === openRegisterId
          ? "OPEN"
          : "CLOSED"
        : undefined;

      return {
        ...register,
        resolvedStatus: register.status ?? fallbackStatus,
      };
    });
  }, [data, isOpenQuerySuccess, openRegisterId]);

  const openCount = rows.filter((row) => row.resolvedStatus === "OPEN").length;
  const closedCount = rows.filter(
    (row) => row.resolvedStatus === "CLOSED",
  ).length;

  const lastClosedAt = useMemo(() => {
    let latest: Date | null = null;

    for (const row of rows) {
      if (row.resolvedStatus !== "CLOSED") {
        continue;
      }

      const date = parseCashRegisterDate(row.closedAt);

      if (!date) {
        continue;
      }

      if (!latest || date.getTime() > latest.getTime()) {
        latest = date;
      }
    }

    return latest;
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (statusFilter === "all") {
      return rows;
    }

    const target: CashRegisterStatus =
      statusFilter === "open" ? "OPEN" : "CLOSED";

    return rows.filter((row) => row.resolvedStatus === target);
  }, [rows, statusFilter]);

  const handleSelectRegister = useCallback(
    (register: CashRegisterHistoryRow) => {
      setSelected(register);
      setDetailOpen(true);
    },
    [],
  );
  const handleCloseDetail = useCallback(() => setDetailOpen(false), []);

  let headerAction: ReactNode = (
    <Button asChild variant="outline">
      <Link to="/cajas">
        <ArrowLeft />
        Volver a caja
      </Link>
    </Button>
  );

  if (isSuccess) {
    headerAction =
      openCount > 0 ? (
        <Button asChild variant="outline">
          <Link to="/cajas">
            <Wallet />
            Ir a caja
          </Link>
        </Button>
      ) : (
        <Button
          asChild
          className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"
        >
          <Link to="/abrir">
            <Unlock />
            Abrir caja
          </Link>
        </Button>
      );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Historial de cajas"
        description="Consulta los turnos de caja abiertos y cerrados, con sus montos y fechas."
        action={headerAction}
      />

      {isSuccess ? (
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Turnos registrados"
            value={rows.length}
            hint={
              closedCount > 0
                ? `${closedCount} cierres registrados`
                : "Aperturas en el historial"
            }
            icon={History}
          />
          <StatCard
            label="Cajas abiertas"
            value={openCount}
            hint={openCount > 0 ? "Turno en curso" : "Sin caja abierta"}
            icon={Unlock}
          />
          <StatCard
            label="Cajas cerradas"
            value={closedCount}
            hint={
              lastClosedAt
                ? `Último cierre: ${formatDate(lastClosedAt)}`
                : "Aún no hay cierres"
            }
            icon={Lock}
          />
        </section>
      ) : null}

      <QueryStateView
        query={historyQuery}
        loadingTitle="Cargando el historial"
        loadingDescription="Estamos consultando los turnos de caja registrados."
        errorTitle="No pudimos cargar el historial"
        errorFallback="Revisa tu conexión e inténtalo de nuevo."
        errorSecondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/cajas">
              <ArrowLeft />
              Volver a caja
            </Link>
          </Button>
        }
        isEmpty={(registers) => registers.length === 0}
        empty={
          <EmptyState
            icon={History}
            title="Todavía no hay cajas registradas"
            description="Cuando abras y cierres tu primer turno, aparecerá aquí con sus montos y fechas."
          />
        }
      >
        {() => (
          <CashRegisterHistoryTable
            rows={filteredRows}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onSelectRegister={handleSelectRegister}
          />
        )}
      </QueryStateView>

      <RegisterDetailDialog
        register={selected}
        open={detailOpen}
        onClose={handleCloseDetail}
      />
    </div>
  );
}

export { CashRegisterHistory };
