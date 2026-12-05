import { ArrowLeft, History, Lock } from "lucide-react";
import { Link } from "react-router-dom";

import { StateView } from "@/components/state-view";
import { Button } from "@/components/ui";
import { parseCashRegisterDate } from "@/lib/cash-register";
import { formatDateTime } from "@/lib/format";

import { CloseCashRegisterSecondaryLink } from "./close-cash-register-links";

type CloseCashRegisterClosedStateProps = {
  closedAt: string | null | undefined;
};

/** The register was already closed: point to the history instead of the form. */
function CloseCashRegisterClosedState({
  closedAt,
}: CloseCashRegisterClosedStateProps) {
  const closedAtDate = parseCashRegisterDate(closedAt);

  return (
    <StateView
      tone="info"
      icon={Lock}
      title="Esta caja ya está cerrada"
      description={
        closedAtDate
          ? `Este turno se cerró el ${formatDateTime(closedAtDate)}. Puedes consultar el arqueo en el historial.`
          : "Este turno ya se cerró. Puedes consultar el arqueo en el historial."
      }
      actions={
        <Button asChild>
          <Link to="/cajas/historial">
            <History />
            Ver historial
          </Link>
        </Button>
      }
      secondaryAction={
        <CloseCashRegisterSecondaryLink to="/cajas">
          <ArrowLeft />
          Volver a caja
        </CloseCashRegisterSecondaryLink>
      }
    />
  );
}

export { CloseCashRegisterClosedState };
