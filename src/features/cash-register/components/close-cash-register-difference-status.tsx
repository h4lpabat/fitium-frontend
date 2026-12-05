import { AlertCircle, CheckCircle2, Info } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/shared/ui";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { cn } from "@/shared/utils/utils";

type CloseCashRegisterDifferenceStatusProps = {
  countedAmount: number | null;
  expectedAmount: number | null;
  difference: number | null;
};

/** Live comparison between the counted cash and the expected amount. */
function CloseCashRegisterDifferenceStatus({
  countedAmount,
  expectedAmount,
  difference,
}: CloseCashRegisterDifferenceStatusProps) {
  return (
    <>
      {difference !== null ? (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            "flex items-center justify-between gap-4 rounded-xl p-4",
            difference === 0
              ? "bg-success/10 text-success"
              : difference > 0
                ? "bg-info/10 text-info"
                : "bg-destructive/10 text-destructive",
          )}
        >
          <div className="flex items-center gap-2.5">
            {difference === 0 ? (
              <CheckCircle2 className="size-5" aria-hidden="true" />
            ) : (
              <AlertCircle className="size-5" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-semibold">
                {difference === 0
                  ? "La caja cuadra perfectamente"
                  : difference > 0
                    ? "Sobrante en caja"
                    : "Faltante en caja"}
              </p>
              <p className="text-xs">
                {difference === 0
                  ? "No hay discrepancias con el sistema."
                  : "Verifica los movimientos o retiros no registrados."}
              </p>
            </div>
          </div>
          <p className="text-lg font-semibold">
            <MoneyAmount amount={difference} signed />
          </p>
        </div>
      ) : null}

      {countedAmount !== null && expectedAmount === null ? (
        <Alert variant="info" role="alert">
          <Info />
          <AlertTitle>Monto esperado no disponible</AlertTitle>
          <AlertDescription>
            El sistema no tiene un monto esperado calculado para este turno.
            Puedes cerrar la caja con el monto contado, pero no se mostrará una
            comparación automática.
          </AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}

export { CloseCashRegisterDifferenceStatus };
