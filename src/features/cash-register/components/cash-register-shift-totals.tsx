import { Banknote, Receipt, TrendingUp, Wallet } from "lucide-react";

import { CashRegisterMovementsMismatchNotice } from "@/features/cash-register/components/cash-register-movements-mismatch-notice";
import { CashRegisterShiftReloadNotice } from "@/features/cash-register/components/cash-register-shift-reload-notice";
import type {
  CashRegisterShift,
  CashRegisterSummary,
} from "@/features/cash-register/types/cash-register.type";
import {
  reconcileCashRegisterMovements,
  type CashRegisterPaymentsByMethod,
} from "@/features/cash-register/utils/cash-register-movements";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { StatCard } from "@/shared/ui/atoms/stat-card";

type CashRegisterShiftTotalsProps = {
  shift: CashRegisterShift;
  onReload: () => void;
  isReloading: boolean;
};

function addUpPaymentsByMethod(paymentsByMethod: CashRegisterPaymentsByMethod) {
  return paymentsByMethod.CASH + paymentsByMethod.CARD + paymentsByMethod.TRANSFER;
}

function getSalesCountHint(summary: CashRegisterSummary): string {
  const salesLabel =
    summary.salesCount === 1
      ? "1 venta registrada"
      : `${summary.salesCount} ventas registradas`;

  if (summary.cancelledSalesCount === 0) {
    return salesLabel;
  }

  const cancelledLabel =
    summary.cancelledSalesCount === 1
      ? "1 anulada"
      : `${summary.cancelledSalesCount} anuladas`;

  return `${salesLabel} · ${cancelledLabel}`;
}

/** Shift totals: always the backend summary's, flagged if movements differ. */
function CashRegisterShiftTotals({
  shift,
  onReload,
  isReloading,
}: CashRegisterShiftTotalsProps) {
  const { summary, movements } = shift;
  const collectedTotal = addUpPaymentsByMethod(summary.paymentsByMethod);
  const reconciliation = reconcileCashRegisterMovements(movements, summary);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Monto inicial"
          value={<MoneyAmount amount={summary.initialAmount} />}
          hint="Efectivo base registrado al abrir"
          icon={Wallet}
        />
        <StatCard
          label="Efectivo esperado"
          value={<MoneyAmount amount={summary.expectedCashNow} />}
          hint="Monto inicial + pagos en efectivo de ventas no anuladas"
          icon={Banknote}
        />
        <StatCard
          label="Cobrado en el turno"
          value={<MoneyAmount amount={collectedTotal} />}
          hint={getSalesCountHint(summary)}
          icon={TrendingUp}
        />
        <StatCard
          label="Saldo por cobrar"
          value={<MoneyAmount amount={summary.pendingBalanceTotal} />}
          hint="De ventas a plazos de este turno"
          icon={Receipt}
        />
      </div>

      {shift.areSalesComplete ? null : (
        <CashRegisterShiftReloadNotice
          title="Puede faltar alguna venta en los movimientos"
          onReload={onReload}
          isReloading={isReloading}
        >
          Las ventas cambiaron mientras se cargaba la lista. Los totales
          mostrados son los de la caja; vuelve a cargar para ver todos los
          movimientos.
        </CashRegisterShiftReloadNotice>
      )}

      {reconciliation.isConsistent ? null : (
        <CashRegisterMovementsMismatchNotice
          movementsTotal={addUpPaymentsByMethod(reconciliation.movementsByMethod)}
          summaryTotal={collectedTotal}
          onReload={onReload}
          isReloading={isReloading}
        />
      )}
    </div>
  );
}

export { CashRegisterShiftTotals };
