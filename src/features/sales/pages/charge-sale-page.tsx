import { ReceiptText } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";

import { useDocumentTitle } from "@/shared/hooks/use-document-title";
import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";

import { ChargeSaleContent } from "../components/charge-sale-content";
import { SaleOpenRegisterGate } from "../components/sale-open-register-gate";
import { useSaleAttempt } from "../hooks/use-sale-attempt";

/**
 * `/ventas/nueva/cobrar`: confirm customer and payment and register the sale.
 * The total is always the one computed with the server's current prices.
 */
function ChargeSalePage() {
  useDocumentTitle("Cobrar venta");
  // Lives in the page: the lock must survive the form being replaced.
  const saleAttempt = useSaleAttempt();
  const { forgetNotRegistered } = saleAttempt;

  // A sale proved missing is only re-sent (with its key) from this visit:
  // after leaving, a later identical sale is a new one with a new key.
  useEffect(() => () => forgetNotRegistered(), [forgetNotRegistered]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cobrar venta"
        description="Confirma el cliente, el pago y el total antes de registrar la venta."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/ventas">
              <ReceiptText aria-hidden="true" />
              Ir a ventas
            </Link>
          </Button>
        }
      />
      <SaleOpenRegisterGate noRegisterDescription="Para cobrar una venta debe haber una caja abierta: la venta entra en ella.">
        {(cashRegister) => (
          <ChargeSaleContent cashRegisterId={cashRegister.id} saleAttempt={saleAttempt} />
        )}
      </SaleOpenRegisterGate>
    </div>
  );
}

export { ChargeSalePage };
