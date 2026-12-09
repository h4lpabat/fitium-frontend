import { HandCoins } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { Skeleton } from "@/shared/ui/atoms/skeleton";

import type { SaleDetailOutput } from "../api/sale-response";
import { useSalePaymentAvailability } from "../hooks/use-sale-payment-availability";
import { getRegisterPaymentPath } from "../utils/sale-payment";

type SaleRegisterPaymentActionProps = {
  sale: Pick<SaleDetailOutput, "id" | "paymentType" | "status" | "pendingBalance">;
};

/**
 * Main action of the detail of a sale that still owes money: a link to the
 * payment screen while a register is open; without one, how to open it.
 */
function SaleRegisterPaymentAction({ sale }: SaleRegisterPaymentActionProps) {
  const { availability } = useSalePaymentAvailability(sale);

  switch (availability) {
    case "allowed":
      return (
        <Button asChild>
          <Link to={getRegisterPaymentPath(sale.id)}>
            <HandCoins aria-hidden="true" />
            Registrar abono
          </Link>
        </Button>
      );
    case "no-open-register":
      return (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted-foreground">
            Para registrar un abono, primero abre la caja.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link to="/abrir">Abrir caja</Link>
          </Button>
        </div>
      );
    case "checking":
      // Same box as the «Registrar abono» button: the header does not jump.
      return (
        <div
          role="status"
          aria-label="Comprobando si se puede registrar un abono"
          className="flex"
        >
          <Skeleton
            aria-hidden="true"
            className="h-10 w-40 rounded-xl pointer-coarse:h-11"
          />
        </div>
      );
    // A failed register check is already shown with its retry by the cancel
    // action (a sale that accepts payments is never cancelled): not twice.
    case "check-failed":
    case "not-installments":
    case "cancelled":
    case "paid":
      return null;
  }
}

export { SaleRegisterPaymentAction };
