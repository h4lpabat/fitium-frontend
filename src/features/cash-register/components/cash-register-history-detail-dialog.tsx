import { DetailDialog } from "@/shared/ui/organisms/detail-dialog";
import {
  CashRegisterAmount,
  CashRegisterDifference,
  CashRegisterStatusBadge,
} from "@/features/cash-register/components/cash-register-values";
import type { CashRegisterHistoryRow } from "@/features/cash-register/types/cash-register.type";
import {
  getCashRegisterDifference,
  parseCashRegisterDate,
} from "@/features/cash-register/utils/cash-register";
import { formatCashRegisterNumber } from "@/features/cash-register/utils/cash-register-number";
import { formatDateTime } from "@/shared/utils/format";

type CashRegisterHistoryDetailDialogProps = {
  register: CashRegisterHistoryRow | null;
  open: boolean;
  onClose: () => void;
};

function CashRegisterHistoryDetailDialog({
  register,
  open,
  onClose,
}: CashRegisterHistoryDetailDialogProps) {
  const difference = register ? getCashRegisterDifference(register) : null;
  const openedAt = parseCashRegisterDate(register?.openedAt);
  const closedAt = parseCashRegisterDate(register?.closedAt);

  return (
    <DetailDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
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
          label: "Caja",
          value: register
            ? formatCashRegisterNumber(register.registerNumber)
            : "No disponible",
        },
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

export { CashRegisterHistoryDetailDialog };
