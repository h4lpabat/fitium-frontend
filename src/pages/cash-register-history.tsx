import { useQuery } from "@tanstack/react-query";
import { useTable } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  History,
  Lock,
  RotateCcw,
  Search,
  Unlock,
  Wallet,
} from "lucide-react";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  getCashRegisterErrorMessage,
  getCashRegisters,
  getOpenCashRegister,
} from "@/api/cash-register.api";
import {
  cashRegisterColumns,
  cashRegisterGlobalFilterFn,
} from "@/columns/cash-register.colums";
import { features } from "@/columns/features";
import {
  CashRegisterAmount,
  CashRegisterDifference,
  CashRegisterStatusBadge,
} from "@/components/cash-register-values";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-view";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Input,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { TablePagination } from "@/components/table-pagination";
import {
  getCashRegisterDifference,
  parseCashRegisterDate,
} from "@/lib/cash-register";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  CASH_REGISTER_HISTORY_QUERY_KEY,
  OPEN_CASH_REGISTER_QUERY_KEY,
  type CashRegisterHistoryRow,
  type CashRegisterStatus,
} from "@/types/cash-register.type";

type StatusFilter = "all" | "open" | "closed";

const statusFilterOptions: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "Todas" },
  { value: "open", label: "Abiertas" },
  { value: "closed", label: "Cerradas" },
];

type SelectedRegister = {
  register: CashRegisterHistoryRow;
  status?: CashRegisterStatus;
};

function DetailItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

function RegisterDetail({
  register,
  status,
}: {
  register: CashRegisterHistoryRow;
  status?: CashRegisterStatus;
}) {
  const difference = getCashRegisterDifference(register);
  const openedAt = parseCashRegisterDate(register.openedAt);
  const closedAt = parseCashRegisterDate(register.closedAt);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/30 p-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Estado del turno
          </p>
          <CashRegisterStatusBadge status={status} />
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

      <dl className="grid gap-4 sm:grid-cols-2">
        <DetailItem
          label="Monto inicial"
          value={<CashRegisterAmount amount={register.initialAmount} />}
        />
        <DetailItem
          label="Monto esperado"
          value={<CashRegisterAmount amount={register.expectedAmount} />}
        />
        <DetailItem
          label="Monto contado"
          value={<CashRegisterAmount amount={register.countedAmount} />}
        />
        <DetailItem
          label="Apertura"
          value={openedAt ? formatDateTime(openedAt) : "No disponible"}
        />
        <DetailItem
          label="Cierre"
          value={closedAt ? formatDateTime(closedAt) : "No disponible"}
        />
      </dl>
    </div>
  );
}

function getPageItems(
  currentPage: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis",
    totalPages,
  ];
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
  const [globalFilter, setGlobalFilter] = useState("");

  const table = useTable({
    features,
    columns: cashRegisterColumns,
    data: rows,
    getRowId: (row) => row.id,
    globalFilterFn: cashRegisterGlobalFilterFn,
    state: { globalFilter },
    autoResetPageIndex: false,
    onGlobalFilterChange: setGlobalFilter,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
    },
    enableSortingRemoval: false,
    sortDescFirst: false,
    meta: { onSelectRegister },
  });

  const pagination = table.state.pagination;
  const pageCount = Math.max(1, table.getPageCount());
  const pageIndex = Math.min(pagination.pageIndex, pageCount - 1);
  const pageSize = pagination.pageSize;
  const currentPage = pageIndex + 1;
  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageRows = table.getRowModel().rows;
  const rangeStart = filteredCount === 0 ? 0 : pageIndex * pageSize + 1;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, filteredCount);
  const pageItems = getPageItems(currentPage, pageCount);

  function goToPage(nextPage: number) {
    table.setPageIndex(Math.min(Math.max(nextPage, 0), pageCount - 1));
  }

  const emptyTitle =
    statusFilter === "open"
      ? "No hay cajas abiertas"
      : statusFilter === "closed"
        ? "No hay cajas cerradas"
        : "Sin resultados";

  const emptyDescription =
    statusFilter === "open"
      ? "No hay turnos abiertos que coincidan con el filtro."
      : statusFilter === "closed"
        ? "No hay turnos cerrados que coincidan con el filtro."
        : "No hay turnos que coincidan con la búsqueda.";

  return (
    <section
      data-slot="data-table"
      className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="space-y-1">
          <h2 className="text-base font-medium tracking-tight">
            Turnos de caja
          </h2>
          <p className="text-sm text-muted-foreground">
            Consulta los montos iniciales, cierres y diferencias de cada turno.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative w-full sm:w-56">
            <Search
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={globalFilter}
              onChange={(event) => {
                setGlobalFilter(event.target.value);
                table.setPageIndex(0);
              }}
              placeholder="Buscar turnos…"
              aria-label="Buscar turnos"
              className="pl-9"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar turnos por estado"
            className="inline-flex h-9 w-fit items-center justify-center rounded-full bg-muted/60 p-1 text-muted-foreground"
          >
            {statusFilterOptions.map((option) => {
              const isActive = statusFilter === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    onStatusFilterChange(option.value);
                    table.setPageIndex(0);
                  }}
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
        </div>
      </header>

      {pageRows.length === 0 ? (
        <div className="px-5 pb-5">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Search aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{emptyTitle}</EmptyTitle>
              <EmptyDescription>{emptyDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <>
          <Table containerClassName="rounded-none bg-transparent shadow-none ring-0">
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();

                    return (
                      <TableHead
                        key={header.id}
                        className={
                          header.column.columnDef.meta?.headerClassName
                        }
                        aria-sort={
                          canSort
                            ? sorted === "asc"
                              ? "ascending"
                              : sorted === "desc"
                                ? "descending"
                                : "none"
                            : undefined
                        }
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-left font-medium transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <table.FlexRender header={header} />
                            {sorted === "asc" ? (
                              <ArrowUp
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            ) : sorted === "desc" ? (
                              <ArrowDown
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            ) : (
                              <ArrowUpDown
                                className="size-3.5 text-muted-foreground/70"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.columnDef.meta?.className}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <TablePagination
            currentPage={currentPage}
            pageCount={pageCount}
            pageItems={pageItems}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={filteredCount}
            onPageChange={(page) => goToPage(page - 1)}
          />
        </>
      )}
    </section>
  );
}

function CashRegisterHistory() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selected, setSelected] = useState<SelectedRegister | null>(null);

  const { data, error, isError, isFetching, isPending, isSuccess, refetch } =
    useQuery({
      queryKey: CASH_REGISTER_HISTORY_QUERY_KEY,
      queryFn: getCashRegisters,
      retry: false,
    });

  const { data: openRegister, isSuccess: isOpenQuerySuccess } = useQuery({
    queryKey: OPEN_CASH_REGISTER_QUERY_KEY,
    queryFn: getOpenCashRegister,
    retry: false,
  });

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
      setSelected({ register, status: register.resolvedStatus });
    },
    [],
  );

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

  let content: ReactNode;

  if (isPending) {
    content = (
      <LoadingState
        title="Cargando el historial"
        description="Estamos consultando los turnos de caja registrados."
      />
    );
  } else if (isError) {
    content = (
      <ErrorState
        title="No pudimos cargar el historial"
        description={getCashRegisterErrorMessage(
          error,
          "Revisa tu conexión e inténtalo de nuevo.",
        )}
        actions={
          <Button onClick={() => void refetch()} disabled={isFetching}>
            {isFetching ? <Spinner className="text-current" /> : <RotateCcw />}
            Reintentar
          </Button>
        }
        secondaryAction={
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
      />
    );
  } else if (rows.length === 0) {
    content = (
      <EmptyState
        icon={History}
        title="Todavía no hay cajas registradas"
        description="Cuando abras y cierres tu primer turno, aparecerá aquí con sus montos y fechas."
      />
    );
  } else {
    content = (
      <CashRegisterHistoryTable
        rows={filteredRows}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onSelectRegister={handleSelectRegister}
      />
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

      {content}

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Detalle del turno</DialogTitle>
            <DialogDescription>
              Consulta los montos y las fechas registradas para esta caja.
            </DialogDescription>
          </DialogHeader>

          {selected ? (
            <RegisterDetail
              register={selected.register}
              status={selected.status}
            />
          ) : null}

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cerrar</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { CashRegisterHistory };
