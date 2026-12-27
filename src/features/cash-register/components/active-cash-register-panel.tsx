import { History, Lock } from "lucide-react";
import { Link } from "react-router-dom";

import { getCashRegisterErrorMessage } from "@/features/cash-register/api/cash-register.api";
import { CashRegisterMovementsTable } from "@/features/cash-register/components/cash-register-movements-table";
import { CashRegisterShiftSkeleton } from "@/features/cash-register/components/cash-register-shift-skeleton";
import { CashRegisterShiftTotals } from "@/features/cash-register/components/cash-register-shift-totals";
import { useCashRegisterShiftQuery } from "@/features/cash-register/hooks/use-cash-register-shift-query";
import type { CashRegister as CashRegisterRecord } from "@/features/cash-register/types/cash-register.type";
import { formatCashRegisterNumber } from "@/features/cash-register/utils/cash-register-number";
import { Badge, Button } from "@/shared/ui";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { parseApiDate } from "@/shared/utils/date";
import { formatDateTime } from "@/shared/utils/format";

function ActiveCashRegisterPanel({
  register,
}: {
  register: CashRegisterRecord;
}) {
  const shiftQuery = useCashRegisterShiftQuery(register.id);
  // An invalid or missing date is treated as "no date" (never "Invalid Date").
  const openedAt = parseApiDate(register.openedAt);

  const handleReloadShift = () => {
    void shiftQuery.refetch();
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]">
        <div className="space-y-2">
          <Badge variant="success">Turno activo</Badge>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">
              La caja {formatCashRegisterNumber(register.registerNumber)} está
              abierta
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {openedAt
                ? `Abierta el ${formatDateTime(openedAt)}. `
                : "El turno está en curso. "}
              Ya puedes registrar ventas y consultar los movimientos del turno.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link to="/cajas/historial">
              <History />
              Historial de cajas
            </Link>
          </Button>
          <Button asChild>
            <Link to={`/cerrar/${register.id}`}>
              <Lock />
              Cerrar caja
            </Link>
          </Button>
        </div>
      </div>

      <QueryStateView
        query={shiftQuery}
        loadingTitle="Cargando los movimientos del turno"
        loading={<CashRegisterShiftSkeleton />}
        errorTitle="No pudimos cargar los movimientos"
        getErrorMessage={getCashRegisterErrorMessage}
        errorFallback="Revisa tu conexión e inténtalo de nuevo."
        titleAs="h2"
        compact
      >
        {(shift, { isRefreshing }) => (
          <>
            <CashRegisterShiftTotals
              shift={shift}
              onReload={handleReloadShift}
              isReloading={isRefreshing}
            />
            <CashRegisterMovementsTable
              movements={shift.movements}
              isRefreshing={isRefreshing}
            />
          </>
        )}
      </QueryStateView>
    </section>
  );
}

export { ActiveCashRegisterPanel };
