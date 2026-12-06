import { MoneyAmount } from "@/shared/ui";
import { DetailDialog } from "@/shared/ui/organisms/detail-dialog";
import type { CustomerSale } from "@/features/customers/types/customer-history";

import {
  CustomerHistoryDate,
  CustomerSaleStatusBadge,
  CustomerSaleTypeBadge,
} from "./customer-history-values";

type CustomerSaleDetailDialogProps = {
  sale: CustomerSale | null;
  open: boolean;
  onClose: () => void;
  returnFocusTo?: () => HTMLElement | null;
  fallbackFocus?: () => HTMLElement | null;
};

/** Detalle de solo lectura de una venta del historial. */
function CustomerSaleDetailDialog({
  sale,
  open,
  onClose,
  returnFocusTo,
  fallbackFocus,
}: CustomerSaleDetailDialogProps) {
  return (
    <DetailDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title="Detalle de la venta"
      description="Consulta la información registrada para esta venta."
      summary={
        sale ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/30 p-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Estado de la venta
              </p>
              <CustomerSaleStatusBadge status={sale.status} />
            </div>

            <div className="space-y-1 text-right">
              <p className="text-xs font-medium text-muted-foreground">
                Saldo pendiente
              </p>
              <MoneyAmount
                amount={sale.pendingBalance}
                tone={sale.pendingBalance > 0 ? "negative" : "positive"}
                className="font-semibold"
              />
            </div>
          </div>
        ) : null
      }
      items={
        sale
          ? [
              {
                label: "Fecha",
                value: (
                  <CustomerHistoryDate value={sale.createdAt} withTime />
                ),
              },
              {
                label: "Tipo de venta",
                value: <CustomerSaleTypeBadge type={sale.paymentType} />,
              },
              {
                label: "Total",
                value: <MoneyAmount amount={sale.total} />,
              },
              {
                label: "Número de venta",
                value: (
                  <span className="break-all font-mono text-xs">{sale.id}</span>
                ),
              },
            ]
          : []
      }
      returnFocusTo={returnFocusTo}
      fallbackFocus={fallbackFocus}
    />
  );
}

export { CustomerSaleDetailDialog };
