import { CashRegisterShiftReloadNotice } from "@/features/cash-register/components/cash-register-shift-reload-notice";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";

type CashRegisterMovementsMismatchNoticeProps = {
  movementsTotal: number;
  summaryTotal: number;
  onReload: () => void;
  isReloading: boolean;
};

/**
 * The listed movements still do not add up to the backend summary after a
 * silent re-read. The totals above are the summary's.
 */
function CashRegisterMovementsMismatchNotice({
  movementsTotal,
  summaryTotal,
  onReload,
  isReloading,
}: CashRegisterMovementsMismatchNoticeProps) {
  return (
    <CashRegisterShiftReloadNotice
      title="Los movimientos no cuadran con el resumen de la caja"
      onReload={onReload}
      isReloading={isReloading}
    >
      {movementsTotal === summaryTotal ? (
        "Los movimientos no coinciden por método de pago con la caja. "
      ) : (
        <>
          Los movimientos suman <MoneyAmount amount={movementsTotal} /> y la
          caja registra <MoneyAmount amount={summaryTotal} />.{" "}
        </>
      )}
      Los totales mostrados son los de la caja; vuelve a cargar para
      actualizar la lista.
    </CashRegisterShiftReloadNotice>
  );
}

export { CashRegisterMovementsMismatchNotice };
