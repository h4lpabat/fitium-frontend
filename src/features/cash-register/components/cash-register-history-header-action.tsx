import { ArrowLeft, Unlock, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui";

type CashRegisterHistoryHeaderActionProps = {
  isHistoryLoaded: boolean;
  hasOpenRegister: boolean;
};

/** Back link until the history loads; then "Ir a caja" or "Abrir caja". */
function CashRegisterHistoryHeaderAction({
  isHistoryLoaded,
  hasOpenRegister,
}: CashRegisterHistoryHeaderActionProps) {
  if (!isHistoryLoaded) {
    return (
      <Button asChild variant="outline">
        <Link to="/cajas">
          <ArrowLeft />
          Volver a caja
        </Link>
      </Button>
    );
  }

  if (hasOpenRegister) {
    return (
      <Button asChild variant="outline">
        <Link to="/cajas">
          <Wallet />
          Ir a caja
        </Link>
      </Button>
    );
  }

  return (
    <Button asChild>
      <Link to="/abrir">
        <Unlock />
        Abrir caja
      </Link>
    </Button>
  );
}

export { CashRegisterHistoryHeaderAction };
