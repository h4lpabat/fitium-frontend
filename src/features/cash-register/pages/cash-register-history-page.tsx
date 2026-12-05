import { ArrowLeft, History } from "lucide-react";
import { Link } from "react-router-dom";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";
import { CashRegisterHistoryDetailDialog } from "@/features/cash-register/components/cash-register-history-detail-dialog";
import { CashRegisterHistoryHeaderAction } from "@/features/cash-register/components/cash-register-history-header-action";
import { CashRegisterHistoryTable } from "@/features/cash-register/components/cash-register-history-table";
import { CashRegisterHistoryTotals } from "@/features/cash-register/components/cash-register-history-totals";
import { useCashRegisterHistoryPage } from "@/features/cash-register/hooks/use-cash-register-history-page";

function CashRegisterHistory() {
  const {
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
  } = useCashRegisterHistoryPage();
  const isHistoryLoaded = historyQuery.isSuccess;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Historial de cajas"
        description="Consulta los turnos de caja abiertos y cerrados, con sus montos y fechas."
        action={
          <CashRegisterHistoryHeaderAction
            isHistoryLoaded={isHistoryLoaded}
            hasOpenRegister={openCount > 0}
          />
        }
      />

      {isHistoryLoaded ? (
        <CashRegisterHistoryTotals
          totalCount={rows.length}
          openCount={openCount}
          closedCount={closedCount}
          lastClosedAt={lastClosedAt}
        />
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

      <CashRegisterHistoryDetailDialog
        register={selectedRegister}
        open={isDetailOpen}
        onClose={handleCloseDetail}
      />
    </div>
  );
}

export { CashRegisterHistory };
