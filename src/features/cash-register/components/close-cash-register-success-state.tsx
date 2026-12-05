import { CheckCircle2, History, Wallet } from "lucide-react";
import type { Ref } from "react";
import { Link } from "react-router-dom";

import { StateView } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";
import { formatCurrency, formatSignedCurrency } from "@/shared/utils/format";

import { CloseCashRegisterSecondaryLink } from "./close-cash-register-links";

type CloseCashRegisterSuccessStateProps = {
  closedAmount: number | null;
  closedDifference: number | null;
  /** Wrapper ref: focus moves to its title after the confirm dialog closes. */
  successRef: Ref<HTMLDivElement>;
};

function describeClosedShift(
  closedAmount: number | null,
  closedDifference: number | null,
) {
  if (closedAmount === null) {
    return "El turno se cerró correctamente.";
  }

  const differenceText =
    closedDifference === null
      ? ""
      : ` y una diferencia de ${formatSignedCurrency(closedDifference)}`;

  return `El turno se cerró con un monto contado de ${formatCurrency(
    closedAmount,
  )}${differenceText}.`;
}

/** Confirmation shown once the shift is closed. */
function CloseCashRegisterSuccessState({
  closedAmount,
  closedDifference,
  successRef,
}: CloseCashRegisterSuccessStateProps) {
  return (
    <div ref={successRef}>
      <StateView
        tone="success"
        icon={CheckCircle2}
        title="Caja cerrada"
        description={describeClosedShift(closedAmount, closedDifference)}
        actions={
          <Button asChild size="lg">
            <Link to="/cajas">
              <Wallet />
              Volver a caja
            </Link>
          </Button>
        }
        secondaryAction={
          <CloseCashRegisterSecondaryLink to="/cajas/historial">
            <History />
            Ver historial
          </CloseCashRegisterSecondaryLink>
        }
      />
    </div>
  );
}

export { CloseCashRegisterSuccessState };
