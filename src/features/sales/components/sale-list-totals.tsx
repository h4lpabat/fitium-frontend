import { HandCoins, ReceiptText, Wallet } from "lucide-react";

import { StatCard } from "@/shared/ui/atoms/stat-card";
import { cn } from "@/shared/utils/utils";
import { formatCurrency } from "@/shared/utils/format";

import type { SaleListTotals as SaleListTotalsValues } from "../utils/sale-list";

function getCancelledSalesHint(cancelledSalesCount: number): string {
  if (cancelledSalesCount === 0) {
    return "Sin contar ventas canceladas";
  }

  return cancelledSalesCount === 1
    ? "1 cancelada no se cuenta"
    : `${cancelledSalesCount} canceladas no se cuentan`;
}

type SaleListTotalsProps = {
  totals: SaleListTotalsValues;
  /** New filters are loading: the figures shown belong to the previous ones. */
  isRefreshing: boolean;
};

/**
 * Totals of the listed sales. «Pagado» is what has been paid towards these
 * sales (total minus pending balance), whatever the method or the day of the
 * payment: it is not the cash register total, which adds up the payments
 * received in one register during its shift.
 */
function SaleListTotals({ totals, isRefreshing }: SaleListTotalsProps) {
  return (
    <section
      aria-label="Totales del filtro"
      aria-busy={isRefreshing}
      className={cn(
        "grid gap-4 transition-opacity sm:grid-cols-3",
        isRefreshing && "opacity-60",
      )}
    >
      <StatCard
        label="Ventas válidas"
        value={totals.salesCount}
        hint={getCancelledSalesHint(totals.cancelledSalesCount)}
        icon={ReceiptText}
      />
      <StatCard
        label="Pagado de estas ventas"
        value={formatCurrency(totals.paidAmount)}
        hint="Incluye abonos hechos después y pagos con tarjeta o transferencia. No es el cuadre de caja."
        icon={Wallet}
      />
      <StatCard
        label="Saldo por cobrar"
        value={formatCurrency(totals.pendingAmount)}
        hint="Lo que aún deben las ventas a plazos listadas"
        icon={HandCoins}
      />
    </section>
  );
}

export { SaleListTotals };
